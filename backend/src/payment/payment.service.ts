import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { OrderService } from '../order/order.service';
import { StripeService } from './stripe.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { toStripeMinorTND } from '../common/stripe-amount';

/**
 * Stripe's types are derived from the client instance rather than imported as a
 * namespace: the package's CJS entry uses `export = StripeConstructor`, so the
 * `Stripe.*` namespace is not addressable under nodenext.
 */
type StripeClient = StripeService['client'];
type StripeEvent = ReturnType<StripeClient['webhooks']['constructEvent']>;

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly orderService: OrderService,
    private readonly stripeService: StripeService,
  ) {}

  /**
   * Reserves stock, creates the PENDING order(s) for the cart, and opens a single
   * PaymentIntent for the server-computed total. The client confirms that intent
   * and a webhook later marks the orders paid. The charge amount is always derived
   * from the orders the server just priced — never from anything the client sent.
   *
   * If the intent cannot be opened (Stripe error, or a non-positive total), the
   * stock reserved a moment ago is released so it is not stranded on dead orders.
   */
  async createCheckout(
    dto: CreateCheckoutDto,
    user: { id: string },
  ): Promise<{ clientSecret: string; orderIds: number[] }> {
    const { orders, grandTotal } = await this.orderService.createPendingForCart(
      dto,
      user,
    );
    const orderIds = orders.map((order) => order.id);

    try {
      if (grandTotal <= 0) {
        throw new BadRequestException('Order total must be greater than zero');
      }

      const intent = await this.stripeService.client.paymentIntents.create(
        {
          amount: toStripeMinorTND(grandTotal),
          currency: 'tnd',
          automatic_payment_methods: { enabled: true },
          metadata: { orderIds: orderIds.join(','), userId: user.id },
        },
        { idempotencyKey: `checkout-${orderIds.join('-')}` },
      );

      if (!intent.client_secret) {
        throw new BadRequestException('Failed to initialize payment');
      }
      return { clientSecret: intent.client_secret, orderIds };
    } catch (err) {
      // The orders can't be paid for, so give their reserved stock back.
      // markFailedAndRestock is idempotent, so a later failure webhook is safe.
      await this.orderService
        .markFailedAndRestock(orderIds)
        .catch(() => undefined);
      throw err;
    }
  }

  /**
   * Verifies a Stripe webhook against the signing secret using the raw request
   * body, then applies its effect. Verification is the trust boundary — an
   * invalid signature is rejected before any order is touched.
   */
  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: StripeEvent;
    try {
      event = this.stripeService.client.webhooks.constructEvent(
        rawBody,
        signature,
        this.stripeService.webhookSecret,
      );
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'unknown error';
      throw new BadRequestException(
        `Webhook signature verification failed: ${reason}`,
      );
    }

    await this.processEvent(event);
  }

  /**
   * Applies a verified event. Only payment-intent outcomes matter to us; the
   * underlying order transitions are idempotent, so Stripe redelivering the same
   * event is safe.
   */
  private async processEvent(event: StripeEvent): Promise<void> {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const intent = event.data.object;
        const orderIds = this.parseOrderIds(intent.metadata);
        if (orderIds.length > 0) {
          await this.orderService.markPaid(orderIds, intent.id);
          this.logger.log(
            `Payment succeeded for order(s) ${orderIds.join(', ')} (${intent.id})`,
          );
        }
        break;
      }
      case 'payment_intent.payment_failed':
      case 'payment_intent.canceled': {
        const intent = event.data.object;
        const orderIds = this.parseOrderIds(intent.metadata);
        if (orderIds.length > 0) {
          await this.orderService.markFailedAndRestock(orderIds);
          this.logger.log(
            `Payment ${event.type} for order(s) ${orderIds.join(', ')} — stock released`,
          );
        }
        break;
      }
      default:
        // Other event types are not relevant to order fulfilment.
        break;
    }
  }

  /** Parses the comma-separated order ids we stored in the PaymentIntent metadata. */
  private parseOrderIds(metadata: Record<string, string> | null): number[] {
    const raw = metadata?.orderIds;
    if (!raw) return [];
    return raw
      .split(',')
      .map((part) => Number(part.trim()))
      .filter((id) => Number.isInteger(id) && id > 0);
  }
}
