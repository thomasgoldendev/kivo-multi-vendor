// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = "CUSTOMER" | "STORE_OWNER" | "ADMIN";
export type StoreStatus = "ACTIVE" | "PENDING" | "SUSPENDED" | "REJECTED";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "DELIVERED"
  | "CANCELLED";

// ─── Models ───────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone?: string;
  image?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface Store {
  id: number;
  name: string;
  description: string;
  logoUrl?: string;
  currentStatus: StoreStatus;
  userId: string;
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
  description?: string;
  price: number;
  storeId: number;
  subCategoryId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: number;
  url: string;
  productId: number;
}

export interface ProductTag {
  id: number;
  name: string;
  productId: number;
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
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  orderId: number;
  productId: number;
}

export interface StoreStatusLog {
  id: number;
  status: StoreStatus;
  reason?: string;
  title: string;
  description?: string;
  isResolved: boolean;
  resolvedAt?: string;
  createdAt: string;
  storeId: number;
}
