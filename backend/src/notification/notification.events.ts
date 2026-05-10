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
  PRODUCT_BANNED: 'notification.product_banned',
  PRODUCT_UNBANNED: 'notification.product_unbanned',
  STORE_VERIFIED: 'notification.store_verified',
  STORE_REJECTED: 'notification.store_rejected',
  STORE_STATUS_CHANGED: 'notification.store_status_changed',
  NEW_SELLER_APPLICATION: 'notification.new_seller_application',
  SELLER_APPLICATION_APPROVED: 'notification.seller_application_approved',
  SELLER_APPLICATION_REJECTED: 'notification.seller_application_rejected',
  SELLER_APPLICATION_MORE_INFO: 'notification.seller_application_more_info',
} as const;
