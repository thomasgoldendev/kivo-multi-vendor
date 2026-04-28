import { useQuery } from "@tanstack/react-query";
import { productApi, type SortOption } from "@/api/product.api";

type Params = {
  categoryIds?: number[];
  subcategoryIds?: number[];
  // legacy single-select (used by store templates)
  categoryId?: number | null;
  subcategoryId?: number | null;
  page: number;
  sort: SortOption;
};

export function useProducts({
  categoryIds,
  subcategoryIds,
  categoryId,
  subcategoryId,
  page,
  sort,
}: Params) {
  return useQuery({
    queryKey: [
      "products",
      { categoryIds, subcategoryIds, categoryId, subcategoryId, page, sort },
    ],
    queryFn: () => {
      // Multi-select path
      if (categoryIds !== undefined || subcategoryIds !== undefined) {
        const catIds = categoryIds ?? [];
        const subIds = subcategoryIds ?? [];
        if (catIds.length > 0 || subIds.length > 0) {
          return productApi.getByCategories(catIds, subIds, page, 20, sort);
        }
        return productApi.getAll(page, 20, sort);
      }
      // Legacy single-select path
      if (categoryId && subcategoryId) {
        return productApi.getByCategoryAndSubcategory(
          categoryId,
          subcategoryId,
          page,
          20,
          sort,
        );
      } else if (categoryId) {
        return productApi.getByCategory(categoryId, page, 20, sort);
      } else {
        return productApi.getAll(page, 20, sort);
      }
    },
  });
}
