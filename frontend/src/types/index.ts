// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = "CUSTOMER" | "SELLER" | "ADMIN";
export type StoreStatus = "ACTIVE" | "PENDING" | "SUSPENDED" | "REJECTED";
export type StoreTemplate = "DEFAULT" | "MINIMAL" | "MODERN" | "CLASSIC";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";
export type PaymentStatus = "UNPAID" | "PAID" | "FAILED" | "REFUNDED";
export type ProductStatus = "AVAILABLE" | "UNAVAILABLE";
export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type StoreStatusReason =
  | "VIOLATION_OF_TERMS"
  | "EMAIL_VERIFICATION"
  | "LEGAL_DOCUMENTS"
  | "PAYMENT_ISSUES"
  | "SCAM_SUSPICION"
  | "STORE_ACTIVATION"
  | "OTHER";

// ─── Pagination ───────────────────────────────────────────────────────────────

export type PaginatedResult<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

// ─── Models ───────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone?: string;
  image?: string;
  role: UserRole;
  isPremium: boolean;
  premiumExpiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Store {
  id: number;
  slug: string;
  name: string;
  description: string;
  logoUrl?: string;
  userId: string;
  template?: StoreTemplate;
  statusLogs?: StoreStatusLog[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubCategory {
  id: number;
  name: string;
  categoryId: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  displayPrice: number;
  salePrice?: number | null;
  stock: number;
  status: ProductStatus;
  storeId: number;
  store?: Store;
  subcategoryId: number;
  thumbnailId?: number;
  tags?: ProductTag[];
  images?: ProductImage[];
  thumbnail?: { url: string } | null;
  subcategory?: { name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: number;
  url: string;
  alt?: string;
  productId: number;
  createdAt: string;
}

export interface ProductTag {
  id: number;
  name: string;
}

export interface Order {
  id: number;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  streetAddress: string;
  notes?: string;
  userId: string;
  storeId: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  stripePaymentIntentId?: string | null;
  paidAt?: string | null;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; name: string; email: string };
  store?: { id: number; name: string };
  orderItems?: OrderItem[];
}

export interface OrderItem {
  id: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  orderId: number;
  productId: number;
  createdAt: string;
  updatedAt: string;
  product?: { id: number; name: string };
}

export interface StoreStatusLog {
  id: number;
  status: StoreStatus;
  reason?: StoreStatusReason;
  title: string;
  description?: string;
  isResolved: boolean;
  resolvedAt?: string;
  createdAt: string;
  storeId: number;
}
