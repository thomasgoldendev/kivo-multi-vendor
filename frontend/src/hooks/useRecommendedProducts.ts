import { useQuery } from "@tanstack/react-query";
import { productApi } from "@/api/product.api";
import { useAuthStore } from "@/stores/auth.store";

export function useRecommendedProducts(limit = 8) {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery({
    queryKey: ["recommended-products", userId ?? "guest"],
    queryFn: () => productApi.getRecommended(limit),
    staleTime: 1000 * 60 * 5,
  });
}
