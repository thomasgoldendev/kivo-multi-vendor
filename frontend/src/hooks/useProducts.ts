import { useQuery } from "@tanstack/react-query";
import { productApi, type SortOption } from "@/api/product.api";

type Params = {
  categoryId: number | null;
  subcategoryId: number | null;
  page: number;
  sort: SortOption;
};

export function useProducts({ categoryId, subcategoryId, page, sort }: Params) {
  return useQuery({
    queryKey: ["products", { categoryId, subcategoryId, page, sort }],
    queryFn: () => {
      if (categoryId && subcategoryId) {
        return productApi.getByCategoryAndSubcategory(
          categoryId,
          subcategoryId,
          page,
          21,
          sort,
        );
      } else if (categoryId) {
        return productApi.getByCategory(categoryId, page, 21, sort);
      } else {
        return productApi.getAll(page, 21, sort);
      }
    },
  });
}
