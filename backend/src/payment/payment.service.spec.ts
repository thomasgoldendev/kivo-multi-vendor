import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { OrderService } from '../order/order.service';
import { StripeService } from './stripe.service';
import { SubscriptionService } from './subscription.service';

const subscriptionHandleEvent = jest.fn();

describe('PaymentService — createCheckout', () => {
  let service: PaymentService;
  let createPendingForCart: jest.Mock;
  let markFailedAndRestock: jest.Mock;
  let setPaymentIntent: jest.Mock;
  let paymentIntentsCreate: jest.Mock;

  const USER = { id: 'buyer-1' };
  const dto = {
    city: 'Tunis',
    state: 'Tunis',
    country: 'Tunisia',
    zipCode: '1000',
    streetAddress: '1 Rue de la Liberte',
    items: [{ productId: 1, quantity: 2 }],
  };

  beforeEach(async () => {
    createPendingForCart = jest
      .fn()
      .mockResolvedValue({ orders: [{ id: 1 }, { id: 2 }], grandTotal: 250 });
    markFailedAndRestock = jest.fn().mockResolvedValue(undefined);
    setPaymentIntent = jest.fn().mockResolvedValue(undefined);
    paymentIntentsCreate = jest
      .fn()
      .mockResolvedValue({ id: 'pi_1', client_secret: 'cs_1' });

    const stripeMock = {
      client: { paymentIntents: { create: paymentIntentsCreate } },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: OrderService,
          useValue: {
            createPendingForCart,
            markFailedAndRestock,
            setPaymentIntent,
          },
        },
        { provide: StripeService, useValue: stripeMock },
        {
          provide: SubscriptionService,
          useValue: { handleEvent: subscriptionHandleEvent },
        },
      ],
    }).compile();
    service = moduleRef.get<PaymentService>(PaymentService);
  });

  it('creates a PaymentIntent for the server-computed total in TND millimes', async () => {
    const result = await service.createCheckout(dto, USER);

    expect(createPendingForCart).toHaveBeenCalledWith(dto, USER);
    expect(paymentIntentsCreate).toHaveBeenCalledTimes(1);
    const [params, options] = paymentIntentsCreate.mock.calls[0] as [
      Record<string, unknown>,
      Record<string, unknown>,
    ];
    expect(params.amount).toBe(25000); // 250 TND -> USD cents at the 1:1 default
    expect(params.currency).toBe('usd');
    expect(params.metadata).toMatchObject({
      orderIds: '1,2',
      userId: 'buyer-1',
    });
    expect(params.automatic_payment_methods).toEqual({ enabled: true });
    expect(options.idempotencyKey).toContain('1-2');
    expect(result).toEqual({ clientSecret: 'cs_1', orderIds: [1, 2] });
  });

  it('stamps the intent id on the orders before returning', async () => {
    await service.createCheckout(dto, USER);

    expect(setPaymentIntent).toHaveBeenCalledWith([1, 2], 'pi_1');
  });

  it('does not stamp an intent id when the intent cannot be created', async () => {
    paymentIntentsCreate.mockRejectedValueOnce(new Error('stripe down'));
    await expect(service.createCheckout(dto, USER)).rejects.toThrow(
      'stripe down',
    );
    expect(setPaymentIntent).not.toHaveBeenCalled();
  });

  it('never trusts a client-supplied amount — only the order total drives the charge', async () => {
    const tampered = { ...dto, totalAmount: 1, amount: 1 };
    await service.createCheckout(tampered, USER);
    const [params] = paymentIntentsCreate.mock.calls[0] as [{ amount: number }];
    expect(params.amount).toBe(25000);
  });

  it('releases reserved stock when the PaymentIntent cannot be created', async () => {
    paymentIntentsCreate.mockRejectedValueOnce(new Error('stripe down'));
    await expect(service.createCheckout(dto, USER)).rejects.toThrow(
      'stripe down',
    );
    expect(markFailedAndRestock).toHaveBeenCalledWith([1, 2]);
  });

  it('rejects a zero total and releases the reserved stock', async () => {
    createPendingForCart.mockResolvedValue({
      orders: [{ id: 9 }],
      grandTotal: 0,
    });
    await expect(service.createCheckout(dto, USER)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(markFailedAndRestock).toHaveBeenCalledWith([9]);
    expect(paymentIntentsCreate).not.toHaveBeenCalled();
  });
});

describe('PaymentService — handleWebhook', () => {
  let service: PaymentService;
  let markPaid: jest.Mock;
  let markFailedAndRestock: jest.Mock;
  let constructEvent: jest.Mock;

  const RAW = Buffer.from('{}');

  beforeEach(async () => {
    markPaid = jest.fn().mockResolvedValue(undefined);
    markFailedAndRestock = jest.fn().mockResolvedValue(undefined);
    constructEvent = jest.fn();

    const stripeMock = {
      client: { webhooks: { constructEvent } },
      webhookSecret: 'whsec_test',
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: OrderService,
          useValue: {
            markPaid,
            markFailedAndRestock,
            createPendingForCart: jest.fn(),
          },
        },
        { provide: StripeService, useValue: stripeMock },
        {
          provide: SubscriptionService,
          useValue: { handleEvent: subscriptionHandleEvent },
        },
      ],
    }).compile();
    service = moduleRef.get<PaymentService>(PaymentService);
  });

  it('routes a subscription event to the subscription service', async () => {
    const event = {
      type: 'customer.subscription.created',
      data: { object: { id: 'sub_1' } },
    };
    constructEvent.mockReturnValue(event);

    await service.handleWebhook(RAW, 'sig');

    expect(subscriptionHandleEvent).toHaveBeenCalledWith(event);
    expect(markPaid).not.toHaveBeenCalled();
  });

  it('verifies the signature against the raw body and marks orders paid on success', async () => {
    constructEvent.mockReturnValue({
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_1', metadata: { orderIds: '1,2' } } },
    });

    await service.handleWebhook(RAW, 'sig');

    expect(constructEvent).toHaveBeenCalledWith(RAW, 'sig', 'whsec_test');
    expect(markPaid).toHaveBeenCalledWith([1, 2], 'pi_1');
    expect(markFailedAndRestock).not.toHaveBeenCalled();
  });

  it('releases stock on payment_intent.payment_failed', async () => {
    constructEvent.mockReturnValue({
      type: 'payment_intent.payment_failed',
      data: { object: { id: 'pi_2', metadata: { orderIds: '3' } } },
    });

    await service.handleWebhook(RAW, 'sig');

    expect(markFailedAndRestock).toHaveBeenCalledWith([3]);
    expect(markPaid).not.toHaveBeenCalled();
  });

  it('releases stock on payment_intent.canceled', async () => {
    constructEvent.mockReturnValue({
      type: 'payment_intent.canceled',
      data: { object: { id: 'pi_3', metadata: { orderIds: '4,5' } } },
    });

    await service.handleWebhook(RAW, 'sig');

    expect(markFailedAndRestock).toHaveBeenCalledWith([4, 5]);
  });

  it('rejects an invalid signature and touches no orders', async () => {
    constructEvent.mockImplementation(() => {
      throw new Error('bad sig');
    });

    await expect(service.handleWebhook(RAW, 'sig')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(markPaid).not.toHaveBeenCalled();
    expect(markFailedAndRestock).not.toHaveBeenCalled();
  });

  it('ignores unrelated event types', async () => {
    constructEvent.mockReturnValue({
      type: 'charge.updated',
      data: { object: {} },
    });

    await service.handleWebhook(RAW, 'sig');

    expect(markPaid).not.toHaveBeenCalled();
    expect(markFailedAndRestock).not.toHaveBeenCalled();
  });

  it('is a no-op when the intent carries no order ids', async () => {
    constructEvent.mockReturnValue({
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_x', metadata: {} } },
    });

    await service.handleWebhook(RAW, 'sig');

    expect(markPaid).not.toHaveBeenCalled();
  });
});

/**
 * Self-healing reconciliation of abandoned checkouts. Orders left UNPAID past
 * the cutoff are matched back to their PaymentIntent and resolved: a succeeded
 * intent recovers a lost webhook, a dead intent releases its reserved stock,
 * and an in-progress intent is left alone. Orders that never got an intent are
 * simply restocked.
 */
describe('PaymentService — reconcileStaleCheckouts', () => {
  let service: PaymentService;
  let findStaleUnpaid: jest.Mock;
  let markPaid: jest.Mock;
  let markFailedAndRestock: jest.Mock;
  let retrieve: jest.Mock;
  let cancel: jest.Mock;

  beforeEach(async () => {
    findStaleUnpaid = jest.fn();
    markPaid = jest.fn().mockResolvedValue(undefined);
    markFailedAndRestock = jest.fn().mockResolvedValue(undefined);
    retrieve = jest.fn();
    cancel = jest.fn().mockResolvedValue(undefined);

    const stripeMock = {
      client: { paymentIntents: { retrieve, cancel } },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: OrderService,
          useValue: {
            findStaleUnpaid,
            markPaid,
            markFailedAndRestock,
            createPendingForCart: jest.fn(),
            setPaymentIntent: jest.fn(),
          },
        },
        { provide: StripeService, useValue: stripeMock },
        {
          provide: SubscriptionService,
          useValue: { handleEvent: subscriptionHandleEvent },
        },
      ],
    }).compile();
    service = moduleRef.get<PaymentService>(PaymentService);
  });

  it('queries stale unpaid orders against a cutoff in the past', async () => {
    findStaleUnpaid.mockResolvedValue([]);

    await service.reconcileStaleCheckouts();

    expect(findStaleUnpaid).toHaveBeenCalledTimes(1);
    const [cutoff] = findStaleUnpaid.mock.calls[0] as [Date];
    expect(cutoff).toBeInstanceOf(Date);
    expect(cutoff.getTime()).toBeLessThan(Date.now());
  });

  it('recovers a lost webhook: a succeeded intent marks its orders paid', async () => {
    findStaleUnpaid.mockResolvedValue([
      { id: 1, stripePaymentIntentId: 'pi_ok' },
      { id: 2, stripePaymentIntentId: 'pi_ok' },
    ]);
    retrieve.mockResolvedValue({ id: 'pi_ok', status: 'succeeded' });

    await service.reconcileStaleCheckouts();

    expect(retrieve).toHaveBeenCalledWith('pi_ok');
    expect(markPaid).toHaveBeenCalledWith([1, 2], 'pi_ok');
    expect(markFailedAndRestock).not.toHaveBeenCalled();
  });

  it('restocks and cancels an intent still requiring a payment method', async () => {
    findStaleUnpaid.mockResolvedValue([
      { id: 3, stripePaymentIntentId: 'pi_dead' },
    ]);
    retrieve.mockResolvedValue({
      id: 'pi_dead',
      status: 'requires_payment_method',
    });

    await service.reconcileStaleCheckouts();

    expect(markFailedAndRestock).toHaveBeenCalledWith([3]);
    expect(cancel).toHaveBeenCalledWith('pi_dead');
    expect(markPaid).not.toHaveBeenCalled();
  });

  it('restocks an already-canceled intent without cancelling it again', async () => {
    findStaleUnpaid.mockResolvedValue([
      { id: 4, stripePaymentIntentId: 'pi_cancelled' },
    ]);
    retrieve.mockResolvedValue({ id: 'pi_cancelled', status: 'canceled' });

    await service.reconcileStaleCheckouts();

    expect(markFailedAndRestock).toHaveBeenCalledWith([4]);
    expect(cancel).not.toHaveBeenCalled();
  });

  it('leaves an in-progress (processing) intent untouched', async () => {
    findStaleUnpaid.mockResolvedValue([
      { id: 5, stripePaymentIntentId: 'pi_proc' },
    ]);
    retrieve.mockResolvedValue({ id: 'pi_proc', status: 'processing' });

    await service.reconcileStaleCheckouts();

    expect(markPaid).not.toHaveBeenCalled();
    expect(markFailedAndRestock).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
  });

  it('restocks orphaned orders that never received a PaymentIntent', async () => {
    findStaleUnpaid.mockResolvedValue([{ id: 6, stripePaymentIntentId: null }]);

    await service.reconcileStaleCheckouts();

    expect(markFailedAndRestock).toHaveBeenCalledWith([6]);
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('isolates a Stripe failure to its intent and keeps reconciling the rest', async () => {
    findStaleUnpaid.mockResolvedValue([
      { id: 7, stripePaymentIntentId: 'pi_boom' },
      { id: 8, stripePaymentIntentId: 'pi_ok2' },
    ]);
    retrieve.mockImplementation((id: string) =>
      id === 'pi_boom'
        ? Promise.reject(new Error('stripe 500'))
        : Promise.resolve({ id: 'pi_ok2', status: 'succeeded' }),
    );

    await service.reconcileStaleCheckouts();

    expect(markPaid).toHaveBeenCalledWith([8], 'pi_ok2');
  });
});
