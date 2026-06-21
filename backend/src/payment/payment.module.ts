import { Module } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { PaymentCleanupService } from './payment-cleanup.service';
import { StripeService } from './stripe.service';
import { SubscriptionService } from './subscription.service';
import { OrderModule } from '../order/order.module';

@Module({
  imports: [OrderModule],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    StripeService,
    SubscriptionService,
    PaymentCleanupService,
  ],
})
export class PaymentModule {}
