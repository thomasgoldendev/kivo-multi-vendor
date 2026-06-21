import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { OrderService } from '../order/order.service';
import { StripeService } from './stripe.service';
import { SubscriptionService } from './subscription.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { tndToStripeUsdMinor } from '../common/stripe-amount';

/**
 * Stripe's types are derived from the client instance rather than imported as a
 * namespace: the package's CJS entry uses `export = StripeConstructor`, so the
 * `Stripe.*` namespace is not addressable under nodenext.
 */
type StripeClient = StripeService['client'];
type StripeEvent = ReturnType<StripeClient['webhooks']['constructEvent']>;
type StripePaymentIntent = Awaited<
  ReturnType<StripeClient['paymentIntents']['retrieve']>
>;

/** Default age, in minutes, after which an unconfirmed checkout is reconciled. */
const DEFAULT_CHECKOUT_STALE_MINUTES = 30;
const MINUTE_MS = 60_000;

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly orderService: OrderService,
    private readonly stripeService: StripeService,
    private readonly subscriptionService: SubscriptionService,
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
          // Stripe can't settle in TND, so the TND total is charged in USD via
          // the configured rate. The UI still shows TND.
          amount: tndToStripeUsdMinor(grandTotal),
          currency: 'usd',
          automatic_payment_methods: { enabled: true },
          metadata: {
            orderIds: orderIds.join(','),
            userId: user.id,
            displayCurrency: 'TND',
            displayAmount: grandTotal.toFixed(3),
          },
        },
        { idempotencyKey: `checkout-${orderIds.join('-')}` },
      );

      if (!intent.client_secret) {
        throw new BadRequestException('Failed to initialize payment');
      }

      // Record the intent on the orders so a later reconciliation sweep can
      // match an abandoned UNPAID order back to its PaymentIntent.
      await this.orderService.setPaymentIntent(orderIds, intent.id);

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
   * Reconciles checkouts left UNPAID past the configured staleness window so
   * abandoned orders don't hold reserved stock forever and a lost webhook can't
   * strand a paid order. Each PaymentIntent is retrieved from Stripe and the
   * orders it covers are resolved by its real status. Every intent is isolated
   * in its own try/catch so one Stripe failure can't abort the whole sweep.
   */
  async reconcileStaleCheckouts(): Promise<void> {
    const cutoff = new Date(Date.now() - this.staleMinutes() * MINUTE_MS);
    const stale = await this.orderService.findStaleUnpaid(cutoff);
    if (stale.length === 0) return;

    // Orders that never received an intent were never charged — release stock.
    const orphaned = stale
      .filter((order) => !order.stripePaymentIntentId)
      .map((order) => order.id);
    if (orphaned.length > 0) {
      try {
        await this.orderService.markFailedAndRestock(orphaned);
        this.logger.log(
          `Reconciled ${orphaned.length} orphaned checkout(s) with no intent — stock released`,
        );
      } catch (err) {
        this.logger.warn(
          `Failed to restock orphaned order(s) ${orphaned.join(', ')}: ${this.errorReason(err)}`,
        );
      }
    }

    // One PaymentIntent can cover several orders (a multi-store cart).
    const byIntent = new Map<string, number[]>();
    for (const order of stale) {
      const intentId = order.stripePaymentIntentId;
      if (!intentId) continue;
      byIntent.set(intentId, [...(byIntent.get(intentId) ?? []), order.id]);
    }

    for (const [intentId, orderIds] of byIntent) {
      try {
        const intent =
          await this.stripeService.client.paymentIntents.retrieve(intentId);
        await this.applyReconciledIntent(intent, orderIds);
      } catch (err) {
        this.logger.warn(
          `Failed to reconcile intent ${intentId}: ${this.errorReason(err)}`,
        );
      }
    }
  }

  /** Resolves the orders an intent covers based on the intent's real status. */
  private async applyReconciledIntent(
    intent: StripePaymentIntent,
    orderIds: number[],
  ): Promise<void> {
    switch (intent.status) {
      case 'succeeded':
        // The success webhook never arrived (or was lost) — recover it now.
        await this.orderService.markPaid(orderIds, intent.id);
        this.logger.log(
          `Reconciled intent ${intent.id} as succeeded — order(s) ${orderIds.join(', ')} marked paid`,
        );
        break;
      case 'requires_payment_method':
      case 'canceled':
        await this.orderService.markFailedAndRestock(orderIds);
        // Cancel the dead intent so it can't be confirmed later. A canceled
        // intent is already terminal, so skip it. Best-effort either way.
        if (intent.status !== 'canceled') {
          await this.stripeService.client.paymentIntents
            .cancel(intent.id)
            .catch(() => undefined);
        }
        this.logger.log(
          `Reconciled intent ${intent.id} as ${intent.status} — order(s) ${orderIds.join(', ')} restocked`,
        );
        break;
      default:
        // processing | requires_action | requires_confirmation — still in
        // flight; leave it for a later sweep or the webhook.
        break;
    }
  }

  /** Configured staleness window in minutes (CHECKOUT_STALE_MINUTES, default 30). */
  private staleMinutes(): number {
    const raw = Number(process.env.CHECKOUT_STALE_MINUTES);
    return Number.isFinite(raw) && raw > 0
      ? raw
      : DEFAULT_CHECKOUT_STALE_MINUTES;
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
      const reason = this.errorReason(err);
      // Logged server-side because Nest does not log 4xx responses by default,
      // and a silently-failing webhook leaves orders stuck as UNPAID.
      this.logger.warn(`Webhook signature verification failed: ${reason}`);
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
    // Subscription / billing events belong to the premium subscription flow.
    if (this.isSubscriptionEvent(event.type)) {
      await this.subscriptionService.handleEvent(event);
      return;
    }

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

  /** Subscription / billing / checkout events are owned by the SubscriptionService. */
  private isSubscriptionEvent(type: string): boolean {
    return (
      type.startsWith('customer.subscription.') ||
      type.startsWith('invoice.') ||
      type === 'checkout.session.completed'
    );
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

  /** Narrows an unknown thrown value to a log-safe message. */
  private errorReason(err: unknown): string {
    return err instanceof Error ? err.message : 'unknown error';
  }
}
