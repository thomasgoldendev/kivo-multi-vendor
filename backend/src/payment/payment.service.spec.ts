import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { OrderService } from '../order/order.service';
import { StripeService } from './stripe.service';

describe('PaymentService — createCheckout', () => {
  let service: PaymentService;
  let createPendingForCart: jest.Mock;
  let markFailedAndRestock: jest.Mock;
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
          useValue: { createPendingForCart, markFailedAndRestock },
        },
        { provide: StripeService, useValue: stripeMock },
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
    expect(params.amount).toBe(250000); // 250 TND -> millimes
    expect(params.currency).toBe('tnd');
    expect(params.metadata).toMatchObject({
      orderIds: '1,2',
      userId: 'buyer-1',
    });
    expect(params.automatic_payment_methods).toEqual({ enabled: true });
    expect(options.idempotencyKey).toContain('1-2');
    expect(result).toEqual({ clientSecret: 'cs_1', orderIds: [1, 2] });
  });

  it('never trusts a client-supplied amount — only the order total drives the charge', async () => {
    const tampered = { ...dto, totalAmount: 1, amount: 1 };
    await service.createCheckout(tampered, USER);
    const params = paymentIntentsCreate.mock.calls[0][0] as { amount: number };
    expect(params.amount).toBe(250000);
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
      ],
    }).compile();
    service = moduleRef.get<PaymentService>(PaymentService);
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
