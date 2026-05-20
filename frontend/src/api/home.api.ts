import { api } from "@/lib/axios";
import type { ProductStatus } from "@/types";
import type { StoreSummary } from "@/api/store.api";

export type FeaturedProduct = {
  id: number;
  name: string;
  displayPrice: number;
  stock: number;
  status: ProductStatus;
  thumbnail?: { url: string } | null;
  images?: { id: number; url: string }[];
  store: { id: number; slug: string; name: string } | null;
};

export type FeaturedData = {
  products: FeaturedProduct[];
  stores: StoreSummary[];
};

export type FeaturedIds = {
  productIds: number[];
  storeIds: number[];
};

export const homeApi = {
  getFeatured: () =>
    api.get<FeaturedData>("/home/featured").then((r) => r.data),

  getFeaturedIds: () =>
    api.get<FeaturedIds>("/home/featured/ids").then((r) => r.data),

  setFeaturedProducts: (items: { productId: number; position: number }[]) =>
    api
      .put<FeaturedData>("/home/featured/products", { items })
      .then((r) => r.data),

  setFeaturedStores: (items: { storeId: number; position: number }[]) =>
    api
      .put<FeaturedData>("/home/featured/stores", { items })
      .then((r) => r.data),
};
