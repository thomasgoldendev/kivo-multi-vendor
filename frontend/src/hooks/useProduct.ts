import { useQuery } from "@tanstack/react-query";
import { productApi } from "@/api/product.api";

export function useProduct(id: number) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => productApi.getById(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}
