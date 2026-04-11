import { useQuery } from "@tanstack/react-query";
import { homeApi } from "@/api/home.api";

export function useFeatured() {
  return useQuery({
    queryKey: ["featured"],
    queryFn: homeApi.getFeatured,
    staleTime: 1000 * 60 * 5,
  });
}
