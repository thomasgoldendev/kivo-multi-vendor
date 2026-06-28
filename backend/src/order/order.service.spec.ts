import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrderService } from './order.service';
import { PrismaService } from '../prisma/prisma.service';
import { sendEmail } from '../auth/mailer';

// Stub the mailer so we can assert it was called without sending anything.
jest.mock('../auth/mailer', () => ({
  sendEmail: jest.fn().mockResolvedValue(undefined),
}));

interface PrismaMock {
  order: {
    findUnique: jest.Mock;
    update: jest.Mock;
  };
}

describe('OrderService — status change email', () => {
  let service: OrderService;
  let prismaMock: PrismaMock;
  const sendEmailMock = sendEmail as jest.MockedFunction<typeof sendEmail>;
  // Admin bypasses the order ownership check, keeping these tests focused on
  // the status-email behaviour rather than authorization.
  const ADMIN = { id: 'admin-1', role: 'ADMIN' };

  beforeEach(async () => {
    sendEmailMock.mockClear();
    prismaMock = {
      order: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get<OrderService>(OrderService);
  });

  it('throws NotFoundException when updating a missing order', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.update(999, { status: 'SHIPPED' }, ADMIN),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prismaMock.order.update).not.toHaveBeenCalled();
  });

  it('sends a status email when the status actually changes', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce({
      id: 1,
      status: 'PENDING',
      user: { email: 'buyer@example.com', name: 'Sam' },
      store: { name: 'Shop' },
      orderItems: [],
    });
    prismaMock.order.update.mockResolvedValueOnce({
      id: 1,
      status: 'SHIPPED',
      user: { email: 'buyer@example.com', name: 'Sam' },
      store: { name: 'Shop' },
      orderItems: [],
    });

    await service.update(1, { status: 'SHIPPED' }, ADMIN);

    // sendEmail is fire-and-forget — wait a tick for the promise chain.
    await new Promise((r) => setImmediate(r));

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    const args = sendEmailMock.mock.calls[0][0];
    expect(args.to).toBe('buyer@example.com');
    expect(args.subject).toContain('SHIPPED');
    expect(args.html).toContain('Sam');
    expect(args.html).toContain('Shop');
  });

  it('does NOT send an email when the new status matches the existing one', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce({
      id: 1,
      status: 'SHIPPED',
      user: { email: 'buyer@example.com', name: 'Sam' },
      store: { name: 'Shop' },
      orderItems: [],
    });
    prismaMock.order.update.mockResolvedValueOnce({
      id: 1,
      status: 'SHIPPED',
      user: { email: 'buyer@example.com', name: 'Sam' },
      store: { name: 'Shop' },
      orderItems: [],
    });

    await service.update(1, { status: 'SHIPPED' }, ADMIN);
    await new Promise((r) => setImmediate(r));

    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it('does NOT send an email for updates that omit status', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce({
      id: 1,
      status: 'PENDING',
      user: { email: 'buyer@example.com', name: 'Sam' },
      store: { name: 'Shop' },
      orderItems: [],
    });
    prismaMock.order.update.mockResolvedValueOnce({
      id: 1,
      status: 'PENDING',
      user: { email: 'buyer@example.com', name: 'Sam' },
      store: { name: 'Shop' },
      orderItems: [],
    });

    await service.update(1, { totalAmount: 99.99 } as never, ADMIN);
    await new Promise((r) => setImmediate(r));

    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it('falls back to "Customer" when the user has no name', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce({
      id: 7,
      status: 'PENDING',
      user: { email: 'anon@example.com', name: null },
      store: { name: 'Shop' },
      orderItems: [],
    });
    prismaMock.order.update.mockResolvedValueOnce({
      id: 7,
      status: 'DELIVERED',
      user: { email: 'anon@example.com', name: null },
      store: { name: 'Shop' },
      orderItems: [],
    });

    await service.update(7, { status: 'DELIVERED' }, ADMIN);
    await new Promise((r) => setImmediate(r));

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(sendEmailMock.mock.calls[0][0].html).toContain('Customer');
  });
});

/**
 * Authorization tests. An order belongs to a customer (Order.userId) and a
 * store whose owner is Store.userId. Viewing is allowed for the customer, the
 * store owner, or an admin; managing (update/delete) is allowed only for the
 * store owner or an admin.
 */
describe('OrderService — authorization', () => {
  let service: OrderService;
  let findUnique: jest.Mock;
  let update: jest.Mock;

  const CUSTOMER = { id: 'buyer-1', role: 'CUSTOMER' };
  const STORE_OWNER = { id: 'owner-1', role: 'SELLER' };
  const STRANGER = { id: 'stranger-9', role: 'SELLER' };

  beforeEach(async () => {
    findUnique = jest.fn().mockResolvedValue({
      id: 1,
      status: 'PENDING',
      userId: CUSTOMER.id,
      user: { email: 'buyer@example.com', name: 'Sam' },
      store: { name: 'Shop', userId: STORE_OWNER.id },
      orderItems: [],
    });
    update = jest.fn().mockResolvedValue({ id: 1 });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        {
          provide: PrismaService,
          useValue: { order: { findUnique, update } },
        },
      ],
    }).compile();
    service = moduleRef.get<OrderService>(OrderService);
  });

  it('lets the customer who placed the order view it', async () => {
    await expect(service.findOneForUser(1, CUSTOMER)).resolves.toMatchObject({
      id: 1,
    });
  });

  it('lets the owning store view the order', async () => {
    await expect(service.findOneForUser(1, STORE_OWNER)).resolves.toMatchObject(
      { id: 1 },
    );
  });

  it('rejects an unrelated user from viewing the order with 403', async () => {
    await expect(service.findOneForUser(1, STRANGER)).rejects.toMatchObject({
      status: 403,
    });
  });

  it('rejects a non-owner from updating the order and never writes', async () => {
    await expect(
      service.update(1, { status: 'SHIPPED' } as never, STRANGER),
    ).rejects.toMatchObject({ status: 403 });
    expect(update).not.toHaveBeenCalled();
  });

  it('forbids the customer from updating the order (manage is owner/admin only)', async () => {
    await expect(
      service.update(1, { status: 'SHIPPED' } as never, CUSTOMER),
    ).rejects.toMatchObject({ status: 403 });
    expect(update).not.toHaveBeenCalled();
  });
});

/**
 * Checkout tests. create() must price every line server-side, keep the order
 * to a single store, decrement stock atomically, and never trust client-
 * supplied userId or totalAmount.
 */
describe('OrderService — checkout (create)', () => {
  let service: OrderService;
  let tx: {
    product: { findMany: jest.Mock; updateMany: jest.Mock };
    order: { create: jest.Mock };
  };
  const USER = { id: 'buyer-1', role: 'CUSTOMER' };

  const product = (over: Record<string, unknown> = {}) => ({
    id: 1,
    displayPrice: 100,
    status: 'AVAILABLE',
    isBanned: false,
    storeId: 5,
    store: { saleEnabled: false, saleDiscountPercent: 0, saleEndsAt: null },
    ...over,
  });

  const baseDto = {
    city: 'Algiers',
    state: 'Algiers',
    country: 'Algeria',
    zipCode: '16000',
    streetAddress: '12 Rue des Fleurs',
  };

  type CreatedOrder = {
    totalAmount: number;
    userId: string;
    storeId: number;
    orderItems: {
      create: {
        productId: number;
        quantity: number;
        unitPrice: number;
        subtotal: number;
      }[];
    };
  };
  const lastCreatedOrder = (): CreatedOrder => {
    const calls = tx.order.create.mock.calls as Array<[{ data: CreatedOrder }]>;
    return calls[0][0].data;
  };

  beforeEach(async () => {
    tx = {
      product: {
        findMany: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      order: {
        create: jest
          .fn()
          .mockImplementation(({ data }: { data: Record<string, unknown> }) =>
            Promise.resolve({ id: 1, ...data }),
          ),
      },
    };
    const prismaMock = {
      $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = moduleRef.get<OrderService>(OrderService);
  });

  it('computes the total server-side and ignores client-supplied price/userId', async () => {
    tx.product.findMany.mockResolvedValue([product({ displayPrice: 100 })]);
    const dto = {
      ...baseDto,
      items: [{ productId: 1, quantity: 2 }],
      totalAmount: 1,
      userId: 'attacker',
    } as never;

    await service.create(dto, USER);

    const created = lastCreatedOrder();
    expect(created.totalAmount).toBe(200);
    expect(created.userId).toBe(USER.id);
    expect(created.storeId).toBe(5);
    expect(created.orderItems.create[0]).toMatchObject({
      productId: 1,
      quantity: 2,
      unitPrice: 100,
      subtotal: 200,
    });
  });

  it('applies an active store sale to the unit price', async () => {
    tx.product.findMany.mockResolvedValue([
      product({
        displayPrice: 100,
        store: { saleEnabled: true, saleDiscountPercent: 25, saleEndsAt: null },
      }),
    ]);

    await service.create(
      { ...baseDto, items: [{ productId: 1, quantity: 1 }] } as never,
      USER,
    );

    expect(lastCreatedOrder().totalAmount).toBe(75);
  });

  it('applies a product-level sale when the store has none', async () => {
    tx.product.findMany.mockResolvedValue([
      product({
        displayPrice: 100,
        saleEnabled: true,
        saleDiscountPercent: 30,
        saleEndsAt: null,
        store: { saleEnabled: false, saleDiscountPercent: 0, saleEndsAt: null },
      }),
    ]);

    await service.create(
      { ...baseDto, items: [{ productId: 1, quantity: 1 }] } as never,
      USER,
    );

    expect(lastCreatedOrder().totalAmount).toBe(70);
  });

  it('charges the larger of a product and store sale', async () => {
    tx.product.findMany.mockResolvedValue([
      product({
        displayPrice: 100,
        saleEnabled: true,
        saleDiscountPercent: 10,
        saleEndsAt: null,
        store: { saleEnabled: true, saleDiscountPercent: 40, saleEndsAt: null },
      }),
    ]);

    await service.create(
      { ...baseDto, items: [{ productId: 1, quantity: 1 }] } as never,
      USER,
    );

    expect(lastCreatedOrder().totalAmount).toBe(60);
  });

  it('rejects when a product does not exist', async () => {
    tx.product.findMany.mockResolvedValue([]);
    await expect(
      service.create(
        { ...baseDto, items: [{ productId: 99, quantity: 1 }] } as never,
        USER,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('rejects a banned or unavailable product', async () => {
    tx.product.findMany.mockResolvedValue([product({ isBanned: true })]);
    await expect(
      service.create(
        { ...baseDto, items: [{ productId: 1, quantity: 1 }] } as never,
        USER,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('rejects items spanning multiple stores', async () => {
    tx.product.findMany.mockResolvedValue([
      product({ id: 1, storeId: 5 }),
      product({ id: 2, storeId: 6 }),
    ]);
    await expect(
      service.create(
        {
          ...baseDto,
          items: [
            { productId: 1, quantity: 1 },
            { productId: 2, quantity: 1 },
          ],
        } as never,
        USER,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('rejects and does not create the order when stock is insufficient', async () => {
    tx.product.findMany.mockResolvedValue([product()]);
    tx.product.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service.create(
        { ...baseDto, items: [{ productId: 1, quantity: 5 }] } as never,
        USER,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('atomically decrements stock for each item before creating the order', async () => {
    tx.product.findMany.mockResolvedValue([product()]);
    await service.create(
      { ...baseDto, items: [{ productId: 1, quantity: 3 }] } as never,
      USER,
    );
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 1, stock: { gte: 3 } },
      data: { stock: { decrement: 3 } },
    });
  });
});

/**
 * Multi-store checkout. createPendingForCart reserves stock for the whole cart
 * in one transaction, splits it into one PENDING order per store, and returns
 * the combined total used to build a single PaymentIntent.
 */
describe('OrderService — multi-store checkout (createPendingForCart)', () => {
  let service: OrderService;
  let tx: {
    product: { findMany: jest.Mock; updateMany: jest.Mock };
    order: { create: jest.Mock };
  };
  let nextId: number;
  const USER = { id: 'buyer-1', role: 'CUSTOMER' };

  const product = (over: Record<string, unknown> = {}) => ({
    id: 1,
    displayPrice: 100,
    status: 'AVAILABLE',
    isBanned: false,
    storeId: 5,
    store: { saleEnabled: false, saleDiscountPercent: 0, saleEndsAt: null },
    ...over,
  });

  const baseDto = {
    city: 'Tunis',
    state: 'Tunis',
    country: 'Tunisia',
    zipCode: '1000',
    streetAddress: '1 Rue de la Liberte',
  };

  beforeEach(async () => {
    nextId = 1;
    tx = {
      product: {
        findMany: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      order: {
        create: jest
          .fn()
          .mockImplementation(({ data }: { data: Record<string, unknown> }) =>
            Promise.resolve({ id: nextId++, ...data }),
          ),
      },
    };
    const prismaMock = {
      $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = moduleRef.get<OrderService>(OrderService);
  });

  it('creates one order per store and returns the combined total', async () => {
    tx.product.findMany.mockResolvedValue([
      product({ id: 1, storeId: 5, displayPrice: 100 }),
      product({ id: 2, storeId: 6, displayPrice: 50 }),
    ]);

    const result = await service.createPendingForCart(
      {
        ...baseDto,
        items: [
          { productId: 1, quantity: 2 },
          { productId: 2, quantity: 1 },
        ],
      } as never,
      USER,
    );

    expect(tx.order.create).toHaveBeenCalledTimes(2);
    expect(result.orders).toHaveLength(2);
    // 2 * 100 (store 5) + 1 * 50 (store 6)
    expect(result.grandTotal).toBe(250);
  });

  it('decrements stock for every line across stores', async () => {
    tx.product.findMany.mockResolvedValue([
      product({ id: 1, storeId: 5 }),
      product({ id: 2, storeId: 6 }),
    ]);

    await service.createPendingForCart(
      {
        ...baseDto,
        items: [
          { productId: 1, quantity: 3 },
          { productId: 2, quantity: 4 },
        ],
      } as never,
      USER,
    );

    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 1, stock: { gte: 3 } },
      data: { stock: { decrement: 3 } },
    });
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 2, stock: { gte: 4 } },
      data: { stock: { decrement: 4 } },
    });
  });

  it('rejects insufficient stock and creates no orders', async () => {
    tx.product.findMany.mockResolvedValue([product({ id: 1, storeId: 5 })]);
    tx.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.createPendingForCart(
        { ...baseDto, items: [{ productId: 1, quantity: 9 }] } as never,
        USER,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.order.create).not.toHaveBeenCalled();
  });
});

/**
 * Webhook-driven payment transitions. markPaid and markFailedAndRestock are the
 * only writers of paymentStatus, and both must be idempotent because Stripe can
 * redeliver the same event more than once.
 */
describe('OrderService — payment status transitions', () => {
  it('markPaid confirms only still-unpaid orders and stamps the intent id', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 2 });
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: { order: { updateMany } } },
      ],
    }).compile();
    const service = moduleRef.get<OrderService>(OrderService);

    await service.markPaid([1, 2], 'pi_123');

    expect(updateMany).toHaveBeenCalledTimes(1);
    const [arg] = updateMany.mock.calls[0] as [
      { where: Record<string, unknown>; data: Record<string, unknown> },
    ];
    expect(arg.where).toMatchObject({
      id: { in: [1, 2] },
      paymentStatus: 'UNPAID',
    });
    expect(arg.data).toMatchObject({
      paymentStatus: 'PAID',
      status: 'CONFIRMED',
      stripePaymentIntentId: 'pi_123',
    });
    expect(arg.data.paidAt).toBeInstanceOf(Date);
  });

  it('markFailedAndRestock restocks each line and cancels the unpaid orders', async () => {
    const tx = {
      order: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 1,
            orderItems: [
              { productId: 10, quantity: 2 },
              { productId: 11, quantity: 1 },
            ],
          },
        ]),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      product: { update: jest.fn().mockResolvedValue({}) },
    };
    const prismaMock = {
      $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    const service = moduleRef.get<OrderService>(OrderService);

    await service.markFailedAndRestock([1]);

    expect(tx.product.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { stock: { increment: 2 } },
    });
    expect(tx.product.update).toHaveBeenCalledWith({
      where: { id: 11 },
      data: { stock: { increment: 1 } },
    });
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [1] } },
      data: { paymentStatus: 'FAILED', status: 'CANCELLED' },
    });
  });

  it('markFailedAndRestock is a no-op when no order is awaiting payment', async () => {
    const tx = {
      order: {
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn(),
      },
      product: { update: jest.fn() },
    };
    const prismaMock = {
      $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    const service = moduleRef.get<OrderService>(OrderService);

    await service.markFailedAndRestock([1]);

    expect(tx.product.update).not.toHaveBeenCalled();
    expect(tx.order.updateMany).not.toHaveBeenCalled();
  });
});

/**
 * Stale-checkout reconciliation helpers. setPaymentIntent stamps the intent id
 * on freshly created orders (no status change), and findStaleUnpaid surfaces
 * orders still awaiting payment past a cutoff so a sweep can reconcile them
 * against Stripe.
 */
describe('OrderService — setPaymentIntent', () => {
  const build = async (updateMany: jest.Mock): Promise<OrderService> => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: { order: { updateMany } } },
      ],
    }).compile();
    return moduleRef.get<OrderService>(OrderService);
  };

  it('stamps the intent id on the orders without changing any status', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 2 });
    const service = await build(updateMany);

    await service.setPaymentIntent([1, 2], 'pi_abc');

    expect(updateMany).toHaveBeenCalledTimes(1);
    const [arg] = updateMany.mock.calls[0] as [
      { where: Record<string, unknown>; data: Record<string, unknown> },
    ];
    expect(arg.where).toEqual({ id: { in: [1, 2] } });
    expect(arg.data).toEqual({ stripePaymentIntentId: 'pi_abc' });
    expect(arg.data).not.toHaveProperty('status');
    expect(arg.data).not.toHaveProperty('paymentStatus');
  });

  it('is a no-op for an empty id list', async () => {
    const updateMany = jest.fn();
    const service = await build(updateMany);

    await service.setPaymentIntent([], 'pi_abc');

    expect(updateMany).not.toHaveBeenCalled();
  });
});

describe('OrderService — findStaleUnpaid', () => {
  it('returns id + intent for UNPAID orders created before the cutoff', async () => {
    const cutoff = new Date('2026-06-16T12:00:00.000Z');
    const findMany = jest.fn().mockResolvedValue([
      { id: 1, stripePaymentIntentId: 'pi_1' },
      { id: 2, stripePaymentIntentId: null },
    ]);
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: { order: { findMany } } },
      ],
    }).compile();
    const service = moduleRef.get<OrderService>(OrderService);

    const result = await service.findStaleUnpaid(cutoff);

    expect(findMany).toHaveBeenCalledTimes(1);
    const [arg] = findMany.mock.calls[0] as [
      { where: Record<string, unknown>; select: Record<string, unknown> },
    ];
    expect(arg.where).toEqual({
      paymentStatus: 'UNPAID',
      createdAt: { lt: cutoff },
    });
    expect(arg.select).toMatchObject({ id: true, stripePaymentIntentId: true });
    expect(result).toEqual([
      { id: 1, stripePaymentIntentId: 'pi_1' },
      { id: 2, stripePaymentIntentId: null },
    ]);
  });
});
