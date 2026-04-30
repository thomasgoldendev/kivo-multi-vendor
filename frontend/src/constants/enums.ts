import type {
  UserRole,
  StoreStatus,
  StoreTemplate,
  OrderStatus,
  ProductStatus,
  StoreStatusReason,
  VerificationStatus,
} from "@/types";

// ─── Enum Value Arrays ───────────────────────────────────────────────────────

export const USER_ROLES: readonly UserRole[] = [
  "CUSTOMER",
  "SELLER",
  "ADMIN",
] as const;

export const STORE_STATUSES: readonly StoreStatus[] = [
  "PENDING",
  "ACTIVE",
  "SUSPENDED",
  "REJECTED",
] as const;

export const STORE_TEMPLATES: readonly StoreTemplate[] = [
  "DEFAULT",
  "MINIMAL",
  "MODERN",
  "CLASSIC",
] as const;

export const PREMIUM_TEMPLATES: readonly StoreTemplate[] = [
  "DEFAULT",
  "MODERN",
] as const;

export const ORDER_STATUSES: readonly OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;

export const PRODUCT_STATUSES: readonly ProductStatus[] = [
  "AVAILABLE",
  "UNAVAILABLE",
] as const;

export const VERIFICATION_STATUSES: readonly VerificationStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;

export const STORE_STATUS_REASONS: readonly StoreStatusReason[] = [
  "VIOLATION_OF_TERMS",
  "EMAIL_VERIFICATION",
  "LEGAL_DOCUMENTS",
  "PAYMENT_ISSUES",
  "SCAM_SUSPICION",
  "STORE_ACTIVATION",
  "OTHER",
] as const;

// ─── Role Combinations (for route guards and UI visibility) ──────────────────

export const ADMIN_ONLY: readonly UserRole[] = ["ADMIN"] as const;
export const SELLER_ONLY: readonly UserRole[] = ["SELLER"] as const;
export const ADMIN_AND_SELLER: readonly UserRole[] = [
  "ADMIN",
  "SELLER",
] as const;

// ─── Enum Display Helpers ────────────────────────────────────────────────────

export const formatStoreStatusReason = (reason: StoreStatusReason): string =>
  reason.replace(/_/g, " ");

export const formatOrderStatus = (status: OrderStatus): string =>
  status.charAt(0) + status.slice(1).toLowerCase();
