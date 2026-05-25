import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NotificationService } from './notification.service';
import { NotificationEvent } from './notification.events';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  notification: {
    create: jest.Mock;
    count: jest.Mock;
    findMany: jest.Mock;
    updateMany: jest.Mock;
  };
  user: { findMany: jest.Mock };
}

describe('NotificationService', () => {
  let service: NotificationService;
  let prismaMock: PrismaMock;
  let eventEmitterMock: { emit: jest.Mock };

  beforeEach(async () => {
    prismaMock = {
      notification: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
        count: jest.fn(),
        findMany: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      user: { findMany: jest.fn() },
    };
    eventEmitterMock = { emit: jest.fn() };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: EventEmitter2, useValue: eventEmitterMock },
      ],
    }).compile();

    service = moduleRef.get<NotificationService>(NotificationService);
  });

  describe('create', () => {
    it('persists the notification row with full event payload', async () => {
      const event = new NotificationEvent(
        'u1',
        'product.banned',
        'Banned',
        'msg',
        { productId: 7 },
      );

      await service.create(event);

      const calls = prismaMock.notification.create.mock.calls as Array<
        [
          {
            data: {
              userId: string;
              type: string;
              title: string;
              message: string;
              metadata: { productId: number };
            };
          },
        ]
      >;
      expect(calls[0][0].data).toEqual({
        userId: 'u1',
        type: 'product.banned',
        title: 'Banned',
        message: 'msg',
        metadata: { productId: 7 },
      });
    });

    it('pushes onto the SSE subject when the user has an open stream', async () => {
      const stream = service.getStream('u1');
      const next = jest.spyOn(stream, 'next');

      await service.create(
        new NotificationEvent('u1', 't', 'title', 'message'),
      );

      expect(next).toHaveBeenCalledTimes(1);
      const calls = next.mock.calls as Array<[{ data: string }]>;
      expect(JSON.parse(calls[0][0].data)).toMatchObject({ id: 1 });
    });

    it('does not throw when no SSE subject exists for the recipient', async () => {
      await expect(
        service.create(new NotificationEvent('offline-user', 't', 'a', 'b')),
      ).resolves.toBeUndefined();
    });
  });

  describe('emit', () => {
    it('forwards the event to EventEmitter2 keyed by type', () => {
      const event = new NotificationEvent(
        'u1',
        'order.shipped',
        'Shipped',
        'm',
      );
      service.emit(event);

      expect(eventEmitterMock.emit).toHaveBeenCalledWith(
        'order.shipped',
        event,
      );
    });
  });

  describe('SSE stream lifecycle', () => {
    it('reuses the same subject across calls for the same user', () => {
      const a = service.getStream('u1');
      const b = service.getStream('u1');
      expect(a).toBe(b);
    });

    it('forgets the stream after removeStream', () => {
      const a = service.getStream('u1');
      service.removeStream('u1');
      const b = service.getStream('u1');
      expect(a).not.toBe(b);
    });
  });

  describe('notifyAdmins', () => {
    it('creates one notification per admin user', async () => {
      prismaMock.user.findMany.mockResolvedValueOnce([
        { id: 'admin-1' },
        { id: 'admin-2' },
        { id: 'admin-3' },
      ]);

      await service.notifyAdmins('store.new', 'New store', 'msg', {
        storeId: 9,
      });

      expect(prismaMock.notification.create).toHaveBeenCalledTimes(3);
      const calls = prismaMock.notification.create.mock.calls as Array<
        [{ data: { userId: string } }]
      >;
      const ids = calls.map((c) => c[0].data.userId).sort();
      expect(ids).toEqual(['admin-1', 'admin-2', 'admin-3']);
    });

    it('skips creates when there are zero admins', async () => {
      prismaMock.user.findMany.mockResolvedValueOnce([]);

      await service.notifyAdmins('x', 't', 'm');

      expect(prismaMock.notification.create).not.toHaveBeenCalled();
    });
  });

  describe('markRead / markAllRead', () => {
    it('scopes markRead by both id AND userId (ownership guard)', async () => {
      await service.markRead(42, 'u1');

      const calls = prismaMock.notification.updateMany.mock.calls as Array<
        [{ where: { id: number; userId: string }; data: { read: boolean } }]
      >;
      expect(calls[0][0].where).toEqual({ id: 42, userId: 'u1' });
      expect(calls[0][0].data).toEqual({ read: true });
    });

    it('markAllRead targets only unread rows for the user', async () => {
      await service.markAllRead('u1');

      const calls = prismaMock.notification.updateMany.mock.calls as Array<
        [{ where: { userId: string; read: boolean }; data: { read: boolean } }]
      >;
      expect(calls[0][0].where).toEqual({ userId: 'u1', read: false });
    });
  });
});
