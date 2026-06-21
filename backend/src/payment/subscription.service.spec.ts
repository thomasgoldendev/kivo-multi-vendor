import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SubscriptionService } from './subscription.service';
import { StripeService } from './stripe.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SubscriptionService', () => {
  let service: SubscriptionService;
  let customersCreate: jest.Mock;
  let sessionsCreate: jest.Mock;
  let portalCreate: jest.Mock;
  let userFindUniqueOrThrow: jest.Mock;
  let userFindFirst: jest.Mock;
  let userUpdate: jest.Mock;

  beforeEach(async () => {
    customersCreate = jest.fn();
    sessionsCreate = jest.fn();
    portalCreate = jest.fn();
    userFindUniqueOrThrow = jest.fn();
    userFindFirst = jest.fn();
    userUpdate = jest.fn().mockResolvedValue(undefined);

    const stripeMock = {
      client: {
        customers: { create: customersCreate },
        checkout: { sessions: { create: sessionsCreate } },
        billingPortal: { sessions: { create: portalCreate } },
      },
    };
    const prismaMock = {
      user: {
        findUniqueOrThrow: userFindUniqueOrThrow,
        findFirst: userFindFirst,
        update: userUpdate,
      },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionService,
        { provide: StripeService, useValue: stripeMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = moduleRef.get<SubscriptionService>(SubscriptionService);

    process.env.STRIPE_PREMIUM_PRICE_ID = 'price_premium';
    process.env.FRONTEND_URL = 'https://app.test';
  });

  describe('createCheckoutSession', () => {
    it('creates and persists a Stripe customer when the user has none', async () => {
      userFindUniqueOrThrow.mockResolvedValue({
        stripeCustomerId: null,
        email: 'seller@test.com',
      });
      customersCreate.mockResolvedValue({ id: 'cus_new' });
      sessionsCreate.mockResolvedValue({ url: 'https://stripe/checkout' });

      await service.createCheckoutSession({ id: 'u1' });

      expect(customersCreate).toHaveBeenCalledTimes(1);
      expect(customersCreate).toHaveBeenCalledWith({
        email: 'seller@test.com',
        metadata: { userId: 'u1' },
      });
      expect(userUpdate).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: { stripeCustomerId: 'cus_new' },
      });
    });

    it('reuses the stored Stripe customer and does not create a new one', async () => {
      userFindUniqueOrThrow.mockResolvedValue({
        stripeCustomerId: 'cus_existing',
        email: 'seller@test.com',
      });
      sessionsCreate.mockResolvedValue({ url: 'https://stripe/checkout' });

      await service.createCheckoutSession({ id: 'u1' });

      expect(customersCreate).not.toHaveBeenCalled();
      expect(userUpdate).not.toHaveBeenCalled();
      expect(sessionsCreate).toHaveBeenCalledWith({
        mode: 'subscription',
        customer: 'cus_existing',
        line_items: [{ price: 'price_premium', quantity: 1 }],
        client_reference_id: 'u1',
        success_url: 'https://app.test/upgrade-success',
        cancel_url: 'https://app.test/upgrade',
      });
    });

    it('opens a subscription checkout for the configured price and returns its url', async () => {
      userFindUniqueOrThrow.mockResolvedValue({
        stripeCustomerId: 'cus_existing',
        email: 'seller@test.com',
      });
      sessionsCreate.mockResolvedValue({
        url: 'https://stripe/checkout/session',
      });

      const res = await service.createCheckoutSession({ id: 'u1' });

      expect(sessionsCreate).toHaveBeenCalledWith({
        mode: 'subscription',
        customer: 'cus_existing',
        line_items: [{ price: 'price_premium', quantity: 1 }],
        client_reference_id: 'u1',
        success_url: 'https://app.test/upgrade-success',
        cancel_url: 'https://app.test/upgrade',
      });
      expect(res).toEqual({ url: 'https://stripe/checkout/session' });
    });
  });

  describe('handleEvent', () => {
    const subscriptionCreated = (overrides = {}) =>
      ({
        type: 'customer.subscription.created',
        data: {
          object: {
            id: 'sub_1',
            customer: 'cus_existing',
            status: 'active',
            cancel_at_period_end: false,
            items: { data: [{ current_period_end: 1_750_000_000 }] },
            ...overrides,
          },
        },
      }) as unknown as Parameters<SubscriptionService['handleEvent']>[0];

    it('activates premium for the matching user on subscription.created', async () => {
      userFindFirst.mockResolvedValue({ id: 'u1' });

      await service.handleEvent(subscriptionCreated());

      expect(userFindFirst).toHaveBeenCalledWith({
        where: { stripeCustomerId: 'cus_existing' },
        select: { id: true },
      });
      expect(userUpdate).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: {
          isPremium: true,
          premiumExpiresAt: new Date(1_750_000_000 * 1000),
          stripeSubscriptionId: 'sub_1',
          cancelAtPeriodEnd: false,
        },
      });
    });

    it('is idempotent when the same event is re-delivered', async () => {
      userFindFirst.mockResolvedValue({ id: 'u1' });

      await service.handleEvent(subscriptionCreated());
      await service.handleEvent(subscriptionCreated());

      const expectedUpdate = {
        where: { id: 'u1' },
        data: {
          isPremium: true,
          premiumExpiresAt: new Date(1_750_000_000 * 1000),
          stripeSubscriptionId: 'sub_1',
          cancelAtPeriodEnd: false,
        },
      };
      expect(userUpdate).toHaveBeenCalledTimes(2);
      expect(userUpdate).toHaveBeenNthCalledWith(1, expectedUpdate);
      expect(userUpdate).toHaveBeenNthCalledWith(2, expectedUpdate);
    });

    it('ignores events for unknown Stripe customers without throwing', async () => {
      userFindFirst.mockResolvedValue(null);

      await expect(
        service.handleEvent(subscriptionCreated()),
      ).resolves.toBeUndefined();
      expect(userUpdate).not.toHaveBeenCalled();
    });

    it('advances expiry and reflects a scheduled cancellation on subscription.updated', async () => {
      userFindFirst.mockResolvedValue({ id: 'u1' });
      const event = {
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: 'sub_1',
            customer: 'cus_existing',
            status: 'active',
            cancel_at_period_end: true,
            items: { data: [{ current_period_end: 1_760_000_000 }] },
          },
        },
      } as unknown as Parameters<SubscriptionService['handleEvent']>[0];

      await service.handleEvent(event);

      expect(userUpdate).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: {
          isPremium: true,
          premiumExpiresAt: new Date(1_760_000_000 * 1000),
          stripeSubscriptionId: 'sub_1',
          cancelAtPeriodEnd: true,
        },
      });
    });

    it('revokes premium and clears the subscription on subscription.deleted', async () => {
      userFindFirst.mockResolvedValue({ id: 'u1' });
      const event = {
        type: 'customer.subscription.deleted',
        data: { object: { id: 'sub_1', customer: 'cus_existing' } },
      } as unknown as Parameters<SubscriptionService['handleEvent']>[0];

      await service.handleEvent(event);

      expect(userUpdate).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: {
          isPremium: false,
          stripeSubscriptionId: null,
          cancelAtPeriodEnd: false,
        },
      });
    });
  });

  describe('createPortalSession', () => {
    it('opens a billing portal session for the stored customer', async () => {
      userFindUniqueOrThrow.mockResolvedValue({
        stripeCustomerId: 'cus_existing',
      });
      portalCreate.mockResolvedValue({ url: 'https://stripe/portal' });

      const res = await service.createPortalSession({ id: 'u1' });

      expect(portalCreate).toHaveBeenCalledWith({
        customer: 'cus_existing',
        return_url: 'https://app.test/upgrade',
      });
      expect(res).toEqual({ url: 'https://stripe/portal' });
    });

    it('throws when the user has no Stripe customer', async () => {
      userFindUniqueOrThrow.mockResolvedValue({ stripeCustomerId: null });

      await expect(
        service.createPortalSession({ id: 'u1' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(portalCreate).not.toHaveBeenCalled();
    });
  });
});
