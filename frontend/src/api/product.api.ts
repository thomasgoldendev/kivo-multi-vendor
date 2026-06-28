import { api } from "@/lib/axios";
import type {
  Product,
  ProductStatus,
  VerificationStatus,
  PaginatedResult,
} from "@/types";

export type ProductSummary = {
  id: number;
  name: string;
  description: string;
  price: number;
  displayPrice: number;
  salePrice: number | null;
  saleEnabled: boolean;
  saleDiscountPercent: number;
  saleEndsAt: string | null;
  stock: number;
  status: ProductStatus;
  isBanned: boolean;
  verificationStatus: VerificationStatus;
  verificationNote?: string | null;
  aiReviewed: boolean;
  aiReviewNote?: string | null;
  adminReviewed: boolean;
  storeId: number;
  subcategoryId: number;
  store: { id: number; slug: string; name: string } | null;
  tags: { id: number; name: string }[];
  thumbnail?: { url: string } | null;
  images?: { id: number; url: string }[];
};

export type StoreCard = {
  id: number;
  name: string;
  displayPrice: number;
  salePrice: number | null;
  stock: number;
  thumbnail?: { url: string } | null;
};

export type StoreCategory = {
  id: number;
  name: string;
  subcategories: { id: number; name: string; count: number }[];
};

export type SortOption = "newest" | "price-asc" | "price-desc";

export type SuggestionCardData = {
  id: number;
  name: string;
  displayPrice: number;
  stock: number;
  store: { id: number; slug: string; name: string } | null;
  thumbnail?: { url: string } | null;
};

export type ProductSuggestionsResponse = {
  betterDeal: SuggestionCardData | null;
  alternatives: SuggestionCardData[];
};

export const productApi = {
  getByStore: (
    storeId: number,
    page = 1,
    limit = 20,
    subcategoryIds?: number[],
    sort: SortOption = "newest",
  ) => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    params.set("sort", sort);
    (subcategoryIds ?? []).forEach((id) =>
      params.append("subcategoryIds", String(id)),
    );
    return api
      .get<
        PaginatedResult<ProductSummary>
      >(`/product/by-store/${storeId}?${params.toString()}`)
      .then((r) => r.data);
  },
  getByStoreCards: (
    storeId: number,
    page = 1,
    limit = 20,
    subcategoryIds?: number[],
    sort: SortOption = "newest",
    minPrice?: number,
    maxPrice?: number,
  ) => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    params.set("sort", sort);
    (subcategoryIds ?? []).forEach((id) =>
      params.append("subcategoryIds", String(id)),
    );
    if (minPrice !== undefined) params.set("minPrice", String(minPrice));
    if (maxPrice !== undefined) params.set("maxPrice", String(maxPrice));
    return api
      .get<
        PaginatedResult<StoreCard>
      >(`/product/by-store/${storeId}/cards?${params.toString()}`)
      .then((r) => r.data);
  },
  getStoreCategories: (storeId: number) =>
    api
      .get<StoreCategory[]>(`/product/store-categories/${storeId}`)
      .then((r) => r.data),
  getStoreFeatured: (storeId: number, ids: number[]) => {
    if (ids.length === 0) return Promise.resolve<StoreCard[]>([]);
    const params = new URLSearchParams();
    params.set("ids", ids.join(","));
    return api
      .get<StoreCard[]>(`/product/by-store/${storeId}/featured?${params.toString()}`)
      .then((r) => r.data);
  },
  getAll: (
    page = 1,
    limit = 20,
    sort: SortOption = "newest",
    search?: string,
  ) =>
    api
      .get<PaginatedResult<ProductSummary>>("/product", {
        params: {
          page,
          limit,
          sort,
          ...(search ? { search } : {}),
        },
      })
      .then((r) => r.data),
  getDashboard: (
    page = 1,
    limit = 20,
    sort: SortOption = "newest",
    search?: string,
    verificationStatus?: VerificationStatus,
    storeId?: number,
  ) =>
    api
      .get<PaginatedResult<ProductSummary>>("/product/dashboard", {
        params: {
          page,
          limit,
          sort,
          ...(search ? { search } : {}),
          ...(verificationStatus ? { verificationStatus } : {}),
          ...(storeId ? { storeId } : {}),
        },
      })
      .then((r) => r.data),
  getByCategory: (
    categoryId: number,
    page = 1,
    limit = 20,
    sort: SortOption = "newest",
  ) =>
    api
      .get<PaginatedResult<ProductSummary>>(
        `/product/by-category/${categoryId}`,
        {
          params: { page, limit, sort },
        },
      )
      .then((r) => r.data),
  getByCategories: (
    categoryIds: number[],
    subcategoryIds: number[],
    page = 1,
    limit = 20,
    sort: SortOption = "newest",
  ) => {
    const params = new URLSearchParams();
    categoryIds.forEach((id) => params.append("categoryIds", String(id)));
    subcategoryIds.forEach((id) => params.append("subcategoryIds", String(id)));
    params.set("page", String(page));
    params.set("limit", String(limit));
    params.set("sort", sort);
    return api
      .get<
        PaginatedResult<ProductSummary>
      >(`/product/by-categories?${params.toString()}`)
      .then((r) => r.data);
  },
  getByCategoryAndSubcategory: (
    categoryId: number,
    subcategoryId: number,
    page = 1,
    limit = 20,
    sort: SortOption = "newest",
  ) =>
    api
      .get<
        PaginatedResult<ProductSummary>
      >(`/product/by-category/${categoryId}/subcategory/${subcategoryId}`, { params: { page, limit, sort } })
      .then((r) => r.data),
  getById: (id: number) =>
    api.get<Product>(`/product/${id}`).then((r) => r.data),
  getSuggestions: (id: number) =>
    api
      .get<ProductSuggestionsResponse>(`/product/${id}/suggestions`)
      .then((r) => r.data),
  getRecommended: (limit = 8) =>
    api
      .get<
        {
          id: number;
          name: string;
          displayPrice: number;
          stock: number;
          store: { id: number; slug: string; name: string } | null;
          thumbnail: { url: string } | null;
          tags: { id: number; name: string }[];
        }[]
      >("/product/recommended", { params: { limit } })
      .then((r) => r.data),
  search: (q: string, limit = 5) =>
    api
      .get<
        {
          id: number;
          name: string;
          displayPrice: number;
          salePrice: number | null;
          thumbnail: { url: string } | null;
          store: { id: number; slug: string; name: string } | null;
        }[]
      >("/product/search", { params: { q, limit } })
      .then((r) => r.data),
  create: (
    data: Pick<
      Product,
      | "name"
      | "price"
      | "displayPrice"
      | "stock"
      | "storeId"
      | "subcategoryId"
      | "description"
    > & { tagIds?: number[] },
  ) => api.post<Product>("/product", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<
      Pick<
        Product,
        "name" | "price" | "displayPrice" | "stock" | "status" | "description"
      >
    > & { tagIds?: number[] },
  ) => api.patch<Product>(`/product/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<Product>(`/product/${id}`).then((r) => r.data),
  setSale: (
    id: number,
    data: {
      saleEnabled: boolean;
      saleDiscountPercent: number;
      saleEndsAt: string | null;
    },
  ) =>
    api
      .patch<{ ok: true }>(`/product/${id}/sale`, data)
      .then((r) => r.data),
  ban: (id: number) =>
    api.patch<Product>(`/product/${id}/ban`).then((r) => r.data),
  unban: (id: number) =>
    api.patch<Product>(`/product/${id}/unban`).then((r) => r.data),
  verify: (id: number, status: VerificationStatus, verificationNote?: string) =>
    api
      .patch<Product>(`/product/${id}/verify`, { status, verificationNote })
      .then((r) => r.data),
  uploadImage: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/product/${id}/image`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  submitForVerification: (id: number) =>
    api
      .post<{ ok: boolean }>(`/product/${id}/submit-verification`)
      .then((r) => r.data),
};
