import { useQuery } from "@tanstack/react-query";
import { sellerApplicationApi } from "@/api/seller-application.api";

export const sellerApplicationKeys = {
  my: ["seller-application", "my"] as const,
  all: (page: number, status?: string, search?: string) =>
    ["seller-application", "all", page, status, search] as const,
};

export function useMySellerApplication() {
  return useQuery({
    queryKey: sellerApplicationKeys.my,
    queryFn: sellerApplicationApi.getMy,
    staleTime: 1000 * 60 * 2,
  });
}

export function useAllSellerApplications(
  page = 1,
  status?: string,
  search?: string,
) {
  return useQuery({
    queryKey: sellerApplicationKeys.all(page, status, search),
    queryFn: () =>
      sellerApplicationApi.getAll(
        page,
        20,
        status as Parameters<typeof sellerApplicationApi.getAll>[2],
        search,
      ),
    staleTime: 1000 * 30,
  });
}
