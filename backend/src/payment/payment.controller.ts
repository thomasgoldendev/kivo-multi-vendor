import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { PaymentService } from './payment.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { CurrentUser } from 'src/auth/current-user.decorator';

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('checkout')
  @UseGuards(AuthGuard)
  // Checkout reserves stock and hits Stripe, so it is rate-limited tighter than
  // the global default: at most 10 attempts per minute per client.
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Reserve stock, create pending order(s), and open a PaymentIntent',
  })
  createCheckout(
    @Body() dto: CreateCheckoutDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.paymentService.createCheckout(dto, user);
  }

  /**
   * Stripe-to-server callback. It is unauthenticated by design — trust comes
   * from verifying the signature against the raw request body, not a session —
   * so it must never be guarded by AuthGuard.
   */
  @Post('webhook')
  @HttpCode(200)
  // Stripe controls the webhook's call rate, not a client — throttling it would
  // drop legitimate payment events, so it opts out of the global rate limit.
  @SkipThrottle()
  @ApiExcludeEndpoint()
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ): Promise<{ received: true }> {
    if (!req.rawBody) {
      throw new BadRequestException(
        'Missing raw body for webhook verification',
      );
    }
    await this.paymentService.handleWebhook(req.rawBody, signature ?? '');
    return { received: true };
  }
}
