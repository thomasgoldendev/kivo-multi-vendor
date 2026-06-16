import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';

/**
 * The Stripe client instance type. The package's CJS entry exports a callable
 * constructor (`export = StripeConstructor`), so `Stripe` in type position
 * resolves to a namespace rather than the instance type — deriving it from the
 * constructor keeps a single source of truth that works under nodenext.
 */
type StripeClient = InstanceType<typeof Stripe>;

/**
 * Thin wrapper that owns the single Stripe client for the app.
 *
 * The client is created lazily on first use rather than in the constructor so
 * the application still boots in development/test without Stripe keys — only
 * payment requests fail, and with a clear message, mirroring the fail-soft env
 * behaviour in {@link validateEnv}.
 */
@Injectable()
export class StripeService {
  private cachedClient: StripeClient | null = null;

  get client(): StripeClient {
    if (!this.cachedClient) {
      const apiKey = process.env.STRIPE_SECRET_KEY;
      if (!apiKey) {
        throw new Error('STRIPE_SECRET_KEY is not configured');
      }
      this.cachedClient = new Stripe(apiKey);
    }
    return this.cachedClient;
  }

  get webhookSecret(): string {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
    }
    return secret;
  }
}
