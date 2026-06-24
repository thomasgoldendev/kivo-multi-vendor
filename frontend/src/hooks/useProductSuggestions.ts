import { useQuery } from "@tanstack/react-query";
import { productApi } from "@/api/product.api";

export function useProductSuggestions(id: number) {
  return useQuery({
    queryKey: ["product-suggestions", id],
    queryFn: () => productApi.getSuggestions(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}
