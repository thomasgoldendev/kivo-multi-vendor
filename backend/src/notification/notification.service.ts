import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NotificationEvent } from './notification.events';
import { Prisma } from 'src/generated/prisma/client';
import { Subject } from 'rxjs';

@Injectable()
export class NotificationService {
  /** Per-user SSE subjects so we can push to connected clients */
  private readonly subjects = new Map<string, Subject<MessageEvent>>();

  constructor(
    private readonly prismaService: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /** Called by the listener to persist and stream a notification */
  async create(event: NotificationEvent): Promise<void> {
    const notification = await this.prismaService.notification.create({
      data: {
        userId: event.userId,
        type: event.type,
        title: event.title,
        message: event.message,
        metadata: (event.metadata ?? undefined) as
          | Prisma.InputJsonValue
          | undefined,
      },
    });

    // Push to SSE stream if user is connected
    const subject = this.subjects.get(event.userId);
    if (subject) {
      subject.next({
        data: JSON.stringify(notification),
      } as MessageEvent);
    }
  }

  /** Emit a notification event (convenience wrapper used by other services) */
  emit(event: NotificationEvent): void {
    this.eventEmitter.emit(event.type, event);
  }

  /** Returns an observable for the SSE endpoint */
  getStream(userId: string): Subject<MessageEvent> {
    if (!this.subjects.has(userId)) {
      this.subjects.set(userId, new Subject<MessageEvent>());
    }
    return this.subjects.get(userId)!;
  }

  removeStream(userId: string): void {
    this.subjects.delete(userId);
  }

  /** Convenience: notify all ADMIN users */
  async notifyAdmins(
    type: string,
    title: string,
    message: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const admins = await this.prismaService.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });
    await Promise.all(
      admins.map((admin) =>
        this.create(
          new NotificationEvent(admin.id, type, title, message, metadata),
        ),
      ),
    );
  }

  /** Convenience: notify a single user */
  async notifyUser(
    userId: string,
    type: string,
    title: string,
    message: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await this.create(
      new NotificationEvent(userId, type, title, message, metadata),
    );
  }

  /** REST: get unread count */
  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const count = await this.prismaService.notification.count({
      where: { userId, read: false },
    });
    return { count };
  }

  /** REST: get latest notifications (paginated) */
  async findAll(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prismaService.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prismaService.notification.count({ where: { userId } }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /** REST: mark one as read */
  async markRead(id: number, userId: string): Promise<void> {
    await this.prismaService.notification.updateMany({
      where: { id, userId },
      data: { read: true },
    });
  }

  /** REST: mark all as read */
  async markAllRead(userId: string): Promise<void> {
    await this.prismaService.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  }
}
