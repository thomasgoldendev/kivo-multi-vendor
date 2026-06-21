import type { OrderStatus, StoreStatus } from "@/types";
import type { SellerApplicationStatus } from "@/api/seller-application.api";

/**
 * One place for status-badge colours. Each status family maps to a semantic
 * tone, and each tone maps to its Tailwind classes — light and `dark:` — so
 * the dark palette is defined once and reused across the customer pages and
 * the admin panels instead of being duplicated per file.
 */
export const BADGE_TONES = [
  "neutral",
  "info",
  "success",
  "warning",
  "danger",
  "processing",
  "shipped",
] as const;

export type BadgeTone = (typeof BADGE_TONES)[number];

export interface BadgeSpec {
  label: string;
  tone: BadgeTone;
}

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral:
    "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800/60 dark:text-gray-300 dark:border-gray-700",
  info: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900",
  success:
    "bg-green-100 text-green-800 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-900",
  warning:
    "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950/50 dark:text-yellow-300 dark:border-yellow-900",
  danger:
    "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900",
  processing:
    "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-900",
  shipped:
    "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900",
};

export function badgeToneClass(tone: BadgeTone): string {
  return TONE_CLASS[tone];
}

export const ORDER_STATUS_BADGE: Record<OrderStatus, BadgeSpec> = {
  PENDING: { label: "Pending", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "info" },
  PROCESSING: { label: "Processing", tone: "processing" },
  SHIPPED: { label: "Shipped", tone: "shipped" },
  DELIVERED: { label: "Delivered", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
  REFUNDED: { label: "Refunded", tone: "neutral" },
};

export const APPLICATION_STATUS_BADGE: Record<
  SellerApplicationStatus,
  BadgeSpec
> = {
  PENDING: { label: "Pending", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  MORE_INFO_REQUESTED: { label: "More Info", tone: "info" },
};

export const STORE_STATUS_BADGE: Record<StoreStatus, BadgeSpec> = {
  ACTIVE: { label: "Active", tone: "success" },
  PENDING: { label: "Pending", tone: "warning" },
  SUSPENDED: { label: "Suspended", tone: "danger" },
  REJECTED: { label: "Rejected", tone: "danger" },
};
