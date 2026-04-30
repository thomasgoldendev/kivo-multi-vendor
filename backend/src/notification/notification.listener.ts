import { OnEvent } from '@nestjs/event-emitter';
import { Injectable } from '@nestjs/common';
import { NotificationEvent, NOTIFICATION_EVENTS } from './notification.events';
import { NotificationService } from './notification.service';

@Injectable()
export class NotificationListener {
  constructor(private readonly notificationService: NotificationService) {}

  @OnEvent(NOTIFICATION_EVENTS.NEW_PRODUCT)
  @OnEvent(NOTIFICATION_EVENTS.NEW_STORE)
  @OnEvent(NOTIFICATION_EVENTS.PRODUCT_VERIFIED)
  @OnEvent(NOTIFICATION_EVENTS.PRODUCT_REJECTED)
  @OnEvent(NOTIFICATION_EVENTS.STORE_VERIFIED)
  @OnEvent(NOTIFICATION_EVENTS.STORE_REJECTED)
  async handle(event: NotificationEvent): Promise<void> {
    await this.notificationService.create(event);
  }
}
