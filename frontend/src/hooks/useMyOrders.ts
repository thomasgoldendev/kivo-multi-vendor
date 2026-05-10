import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@/api/order.api";

export const myOrdersKeys = {
  list: (page: number) => ["my-orders", page] as const,
};

export function useMyOrders(page = 1) {
  return useQuery({
    queryKey: myOrdersKeys.list(page),
    queryFn: () => orderApi.getMy(page, 5),
    staleTime: 1000 * 60,
  });
}
