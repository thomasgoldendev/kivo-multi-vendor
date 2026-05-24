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
      service.update(999, { status: 'SHIPPED' }),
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

    await service.update(1, { status: 'SHIPPED' });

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

    await service.update(1, { status: 'SHIPPED' });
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

    await service.update(1, { totalAmount: 99.99 } as never);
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

    await service.update(7, { status: 'DELIVERED' });
    await new Promise((r) => setImmediate(r));

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(sendEmailMock.mock.calls[0][0].html).toContain('Customer');
  });
});
