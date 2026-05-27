import { api } from "@/lib/axios";
import type {
  Store,
  StoreStatus,
  StoreStatusReason,
  StoreTemplate,
  PaginatedResult,
} from "@/types";
import type { StoreCustomization } from "@/lib/customization/types";

export type StoreSummary = {
  id: number;
  slug: string;
  name: string;
  description: string;
  logoUrl?: string | null;
  thumbnailUrl?: string | null;
  userId: string;
  currentStatus: StoreStatus;
  template?: StoreTemplate;
  aiReviewed: boolean;
  aiReviewNote?: string | null;
  adminReviewed: boolean;
  createdAt: string;
  saleEnabled?: boolean;
  saleDiscountPercent?: number;
  saleLabel?: string;
  saleEndsAt?: string | null;
  _count?: { products: number };
  statusLogs: {
    id: number;
    status: StoreStatus;
    reason?: StoreStatusReason | null;
    title: string;
    description?: string | null;
    isResolved: boolean;
    resolvedAt?: string | null;
    createdAt: string;
    storeId: number;
  }[];
};

export type StoreName = { id: number; name: string };

export type StorePageData = {
  id: number;
  slug: string;
  name: string;
  description: string;
  logoUrl?: string | null;
  thumbnailUrl?: string | null;
  template?: StoreTemplate;
  saleEnabled: boolean;
  saleDiscountPercent: number;
  saleLabel: string;
  saleEndsAt: string | null;
};

export const storeApi = {
  getAll: (page = 1, limit = 10, search?: string) =>
    api
      .get<
        PaginatedResult<StoreSummary>
      >("/store", { params: { page, limit, ...(search ? { search } : {}) } })
      .then((r) => r.data),
  getDashboard: (page = 1, limit = 10, search?: string, status?: StoreStatus) =>
    api
      .get<
        PaginatedResult<StoreSummary>
      >("/store/dashboard", { params: { page, limit, ...(search ? { search } : {}), ...(status ? { status } : {}) } })
      .then((r) => r.data),
  search: (page = 1, limit = 10, search?: string) =>
    api
      .get<
        PaginatedResult<StoreSummary>
      >("/store/search", { params: { page, limit, ...(search ? { search } : {}) } })
      .then((r) => r.data),
  getNames: () =>
    api.get<StoreName[]>("/store/store-names").then((r) => r.data),
  getById: (id: number) => api.get<Store>(`/store/${id}`).then((r) => r.data),
  getBySlug: (slug: string) =>
    api.get<Store>(`/store/by-slug/${slug}`).then((r) => r.data),
  getPageData: (id: number) =>
    api.get<StorePageData>(`/store/${id}/page`).then((r) => r.data),
  getPageDataBySlug: (slug: string) =>
    api.get<StorePageData>(`/store/by-slug/${slug}/page`).then((r) => r.data),
  getCustomizationBySlug: (slug: string) =>
    api
      .get<StoreCustomization>(`/store/by-slug/${slug}/customization`)
      .then((r) => r.data),
  updateCustomization: (id: number, dto: StoreCustomization) =>
    api
      .patch<{ ok: true }>(`/store/${id}/customization`, dto)
      .then((r) => r.data),
  updateSale: (
    id: number,
    payload: {
      saleEnabled: boolean;
      saleDiscountPercent: number;
      saleLabel: string;
      saleEndsAt: string | null;
    },
  ) =>
    api.patch<{ ok: true }>(`/store/${id}/sale`, payload).then((r) => r.data),
  aiRedesign: (
    id: number,
    payload: { prompt: string; storeName?: string; storeDescription?: string },
  ) =>
    api
      .post<StoreCustomization>(`/store/${id}/ai-redesign`, payload)
      .then((r) => r.data),
  create: (
    data: Pick<Store, "name" | "description" | "logoUrl"> & {
      userId: string;
    },
  ) => api.post<Store>("/store", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<
      Pick<Store, "name" | "description" | "logoUrl"> & { userId: string }
    >,
  ) => api.patch<Store>(`/store/${id}`, data).then((r) => r.data),
  changeStatus: (
    id: number,
    data: {
      status: StoreStatus;
      reason?: StoreStatusReason;
      title: string;
      description?: string;
    },
  ) => api.patch(`/store/${id}/status`, data).then((r) => r.data),
  remove: (id: number) => api.delete<Store>(`/store/${id}`).then((r) => r.data),
  uploadLogo: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/store/${id}/logo`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  uploadThumbnail: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/store/${id}/thumbnail`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  submitForVerification: (id: number) =>
    api
      .post<{ ok: boolean }>(`/store/${id}/submit-verification`)
      .then((r) => r.data),
  uploadBanner: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post<{ url: string }>(`/store/${id}/banner`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  setTemplate: (id: number, template: StoreTemplate) =>
    api.patch<Store>(`/store/${id}`, { template }).then((r) => r.data),
};
