export class NotificationEvent {
  constructor(
    public readonly userId: string,
    public readonly type: string,
    public readonly title: string,
    public readonly message: string,
    public readonly metadata?: Record<string, unknown>,
  ) {}
}

export const NOTIFICATION_EVENTS = {
  NEW_PRODUCT: 'notification.new_product',
  NEW_STORE: 'notification.new_store',
  PRODUCT_VERIFIED: 'notification.product_verified',
  PRODUCT_REJECTED: 'notification.product_rejected',
  STORE_VERIFIED: 'notification.store_verified',
  STORE_REJECTED: 'notification.store_rejected',
} as const;
