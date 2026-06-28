import { useQuery } from "@tanstack/react-query";
import { productApi } from "@/api/product.api";
import type { VerificationStatus, StoreStatus } from "@/types";
import { storeApi } from "@/api/store.api";
import { orderApi } from "@/api/order.api";
import { storeStatusLogApi } from "@/api/store-status-log.api";
import { categoryApi } from "@/api/category.api";
import { subCategoryApi } from "@/api/sub-category.api";
import { productTagApi } from "@/api/product-tag.api";
import { userApi } from "@/api/user.api";
import { analyticsApi } from "@/api/analytics.api";

// ─── Key factory ──────────────────────────────────────────────────────────────

export const adminKeys = {
  products: (
    page: number,
    search: string,
    verificationStatus?: VerificationStatus,
  ) => ["admin", "products", page, search, verificationStatus] as const,
  saleProducts: (storeId: number, page: number, search: string) =>
    ["seller", "sale-products", storeId, page, search] as const,
  stores: (page: number, search: string, status?: StoreStatus) =>
    ["admin", "stores", page, search, status] as const,
  orders: (page: number, search: string) =>
    ["admin", "orders", page, search] as const,
  storeStatusLogs: (page: number, search: string) =>
    ["admin", "store-status-logs", page, search] as const,
  categories: (page: number, search: string) =>
    ["admin", "categories", page, search] as const,
  subCategories: (page: number, search: string) =>
    ["admin", "sub-categories", page, search] as const,
  productTags: (page: number, search: string) =>
    ["admin", "product-tags", page, search] as const,
  users: (page: number, search: string) =>
    ["admin", "users", page, search] as const,
  storeNames: () => ["admin", "store-names"] as const,
  userEmails: () => ["admin", "user-emails"] as const,
  categoryNames: () => ["admin", "category-names"] as const,
  allProductTags: () => ["admin", "all-product-tags"] as const,
  analytics: () => ["admin", "analytics"] as const,
  sellerAnalytics: () => ["seller", "analytics"] as const,
};

// ─── List queries ─────────────────────────────────────────────────────────────

export function useAdminProducts(
  page: number,
  search: string,
  verificationStatus?: VerificationStatus,
) {
  return useQuery({
    queryKey: adminKeys.products(page, search, verificationStatus),
    queryFn: () =>
      productApi.getDashboard(
        page,
        20,
        "newest",
        search || undefined,
        verificationStatus,
      ),
  });
}

/** A seller's products for one store, used by the per-product sale manager. */
export function useSaleProducts(
  storeId: number | null,
  page: number,
  search: string,
  pageSize = 8,
) {
  return useQuery({
    queryKey: adminKeys.saleProducts(storeId ?? 0, page, search),
    queryFn: () =>
      productApi.getDashboard(
        page,
        pageSize,
        "newest",
        search || undefined,
        undefined,
        storeId ?? undefined,
      ),
    enabled: storeId != null,
  });
}

export function useAdminStores(
  page: number,
  search: string,
  status?: StoreStatus,
) {
  return useQuery({
    queryKey: adminKeys.stores(page, search, status),
    queryFn: () => storeApi.getDashboard(page, 10, search || undefined, status),
  });
}

export function useAdminOrders(page: number, search: string) {
  return useQuery({
    queryKey: adminKeys.orders(page, search),
    queryFn: () => orderApi.getDashboard(page, 10, search || undefined),
  });
}

export function useAdminStoreStatusLogs(page: number, search: string) {
  return useQuery({
    queryKey: adminKeys.storeStatusLogs(page, search),
    queryFn: () =>
      storeStatusLogApi.getDashboard(page, 10, search || undefined),
  });
}

export function useAdminCategories(page: number, search: string) {
  return useQuery({
    queryKey: adminKeys.categories(page, search),
    queryFn: () => categoryApi.getAll(page, 10, search || undefined),
  });
}

export function useAdminSubCategories(page: number, search: string) {
  return useQuery({
    queryKey: adminKeys.subCategories(page, search),
    queryFn: () => subCategoryApi.getAll(page, 10, search || undefined),
  });
}

export function useAdminProductTags(page: number, search: string) {
  return useQuery({
    queryKey: adminKeys.productTags(page, search),
    queryFn: () => productTagApi.getAll(page, 10, search || undefined),
  });
}

export function useAdminUsers(page: number, search: string) {
  return useQuery({
    queryKey: adminKeys.users(page, search),
    queryFn: () => userApi.getDisplay(page, 10, search || undefined),
  });
}

// ─── Lookup queries (stable, long staleTime) ──────────────────────────────────

export function useAdminStoreNames() {
  return useQuery({
    queryKey: adminKeys.storeNames(),
    queryFn: () => storeApi.getNames(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useAdminUserEmails() {
  return useQuery({
    queryKey: adminKeys.userEmails(),
    queryFn: () => userApi.getWithEmails(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useAdminCategoryNames() {
  return useQuery({
    queryKey: adminKeys.categoryNames(),
    queryFn: () => categoryApi.getNames(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useAdminAllProductTags() {
  return useQuery({
    queryKey: adminKeys.allProductTags(),
    queryFn: () => productTagApi.getAll(1, 100),
    staleTime: 1000 * 60 * 5,
  });
}

export function useAdminAnalytics() {
  return useQuery({
    queryKey: adminKeys.analytics(),
    queryFn: () => analyticsApi.getSummary(),
    staleTime: 1000 * 60 * 2, // 2-minute cache
    refetchInterval: 1000 * 60 * 5, // auto-refresh every 5 min
  });
}

export function useSellerAnalytics() {
  return useQuery({
    queryKey: adminKeys.sellerAnalytics(),
    queryFn: () => analyticsApi.getStoreSummary(),
    staleTime: 1000 * 60 * 2,
    refetchInterval: 1000 * 60 * 5,
  });
}
