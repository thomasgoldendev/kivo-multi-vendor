import { useQuery } from "@tanstack/react-query";
import { storeApi } from "@/api/store.api";
import { productApi, type SortOption } from "@/api/product.api";

export function useStorePageData(storeId: number) {
  return useQuery({
    queryKey: ["store", storeId, "page"],
    queryFn: () => storeApi.getPageData(storeId),
    enabled: Number.isFinite(storeId) && storeId > 0,
  });
}

export function useStorePageDataBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["store", "by-slug", slug, "page"],
    queryFn: () => storeApi.getPageDataBySlug(slug as string),
    enabled: !!slug,
  });
}

export function useStoreCustomization(slug: string | undefined) {
  return useQuery({
    queryKey: ["store", "by-slug", slug, "customization"],
    queryFn: () => storeApi.getCustomizationBySlug(slug as string),
    enabled: !!slug,
  });
}

export function useStoreCategories(storeId: number) {
  return useQuery({
    queryKey: ["store", storeId, "categories"],
    queryFn: () => productApi.getStoreCategories(storeId),
    enabled: Number.isFinite(storeId) && storeId > 0,
  });
}

type StoreProductsParams = {
  storeId: number;
  page: number;
  subcategoryIds?: number[];
  sort: SortOption;
};

export function useStoreProducts({
  storeId,
  page,
  subcategoryIds,
  sort,
}: StoreProductsParams) {
  return useQuery({
    queryKey: ["store", storeId, "products", { page, subcategoryIds, sort }],
    queryFn: () =>
      productApi.getByStoreCards(storeId, page, 20, subcategoryIds, sort),
    enabled: Number.isFinite(storeId) && storeId > 0,
  });
}
