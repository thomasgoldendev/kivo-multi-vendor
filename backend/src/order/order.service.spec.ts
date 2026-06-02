import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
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
