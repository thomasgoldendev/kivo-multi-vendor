import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { PrismaService } from '../prisma/prisma.service';

type StripeClient = StripeService['client'];
type StripeEvent = ReturnType<StripeClient['webhooks']['constructEvent']>;
type StripeSubscription = Extract<
  StripeEvent,
  { type: 'customer.subscription.created' }
>['data']['object'];

/**
 * Owns the premium recurring-subscription flow: opening a Stripe Checkout
 * session for a seller, and mapping subscription lifecycle webhooks onto the
 * user's `isPremium` / `premiumExpiresAt` entitlement.
 */
@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(
    private readonly stripeService: StripeService,
    private readonly prismaService: PrismaService,
  ) {}

  async createCheckoutSession(user: { id: string }): Promise<{ url: string }> {
    const dbUser = await this.prismaService.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { stripeCustomerId: true, email: true },
    });

    let customerId = dbUser.stripeCustomerId;
    if (!customerId) {
      const customer = await this.stripeService.client.customers.create({
        email: dbUser.email,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await this.prismaService.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await this.stripeService.client.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: this.premiumPriceId(), quantity: 1 }],
      client_reference_id: user.id,
      success_url: `${this.frontendUrl()}/upgrade-success`,
      cancel_url: `${this.frontendUrl()}/upgrade`,
    });

    if (!session.url) {
      throw new BadRequestException('Failed to start checkout');
    }
    return { url: session.url };
  }

  async createPortalSession(user: { id: string }): Promise<{ url: string }> {
    const dbUser = await this.prismaService.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { stripeCustomerId: true },
    });
    if (!dbUser.stripeCustomerId) {
      throw new BadRequestException('No active subscription to manage');
    }
    const session =
      await this.stripeService.client.billingPortal.sessions.create({
        customer: dbUser.stripeCustomerId,
        return_url: `${this.frontendUrl()}/upgrade`,
      });
    return { url: session.url };
  }

  async handleEvent(event: StripeEvent): Promise<void> {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await this.applySubscription(event.data.object);
        break;
      case 'customer.subscription.deleted':
        await this.revokeSubscription(event.data.object);
        break;
      default:
        break;
    }
  }

  /** Maps a Stripe subscription onto the matching user's premium entitlement. */
  private async applySubscription(sub: StripeSubscription): Promise<void> {
    const userId = await this.findUserIdByCustomer(sub);
    if (!userId) return;
    const active = sub.status === 'active' || sub.status === 'trialing';
    // Stripe moved the billing period onto the subscription item; for our
    // single-price plan the first item carries the current period end.
    const periodEnd = sub.items.data[0]?.current_period_end ?? null;
    await this.prismaService.user.update({
      where: { id: userId },
      data: {
        isPremium: active,
        premiumExpiresAt: periodEnd ? new Date(periodEnd * 1000) : null,
        stripeSubscriptionId: sub.id,
        cancelAtPeriodEnd: sub.cancel_at_period_end ?? false,
      },
    });
  }

  /** A deleted/ended subscription revokes premium and detaches the sub id. */
  private async revokeSubscription(sub: StripeSubscription): Promise<void> {
    const userId = await this.findUserIdByCustomer(sub);
    if (!userId) return;
    await this.prismaService.user.update({
      where: { id: userId },
      data: {
        isPremium: false,
        stripeSubscriptionId: null,
        cancelAtPeriodEnd: false,
      },
    });
  }

  /** Resolves our user id from a subscription's Stripe customer, or null. */
  private async findUserIdByCustomer(
    sub: StripeSubscription,
  ): Promise<string | null> {
    const customerId =
      typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
    const user = await this.prismaService.user.findFirst({
      where: { stripeCustomerId: customerId },
      select: { id: true },
    });
    if (!user) {
      this.logger.warn(`No user found for Stripe customer ${customerId}`);
      return null;
    }
    return user.id;
  }

  /** The configured recurring Stripe Price for the monthly Premium plan. */
  private premiumPriceId(): string {
    const id = process.env.STRIPE_PREMIUM_PRICE_ID;
    if (!id) {
      throw new BadRequestException('Premium price is not configured');
    }
    return id;
  }

  private frontendUrl(): string {
    return process.env.FRONTEND_URL ?? '';
  }
}
