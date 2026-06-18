import { StripeService } from './stripe.service';

describe('StripeService', () => {
  const original = process.env;

  beforeEach(() => {
    process.env = { ...original };
  });

  afterEach(() => {
    process.env = original;
  });

  describe('client', () => {
    it('throws a clear error when STRIPE_SECRET_KEY is missing', () => {
      delete process.env.STRIPE_SECRET_KEY;
      const service = new StripeService();
      expect(() => service.client).toThrow(
        'STRIPE_SECRET_KEY is not configured',
      );
    });

    it('lazily constructs and caches a single client', () => {
      process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
      const service = new StripeService();
      const first = service.client;
      const second = service.client;
      expect(first).toBe(second);
    });
  });

  describe('webhookSecret', () => {
    it('throws when STRIPE_WEBHOOK_SECRET is missing', () => {
      delete process.env.STRIPE_WEBHOOK_SECRET;
      const service = new StripeService();
      expect(() => service.webhookSecret).toThrow(
        'STRIPE_WEBHOOK_SECRET is not configured',
      );
    });

    it('returns the configured secret', () => {
      process.env.STRIPE_WEBHOOK_SECRET = 'whsec_123';
      const service = new StripeService();
      expect(service.webhookSecret).toBe('whsec_123');
    });
  });
});
