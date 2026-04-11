import { useInfiniteQuery } from "@tanstack/react-query";
import { storeApi } from "@/api/store.api";

const PAGE_SIZE = 6;

export function useStores(search: string) {
  return useInfiniteQuery({
    queryKey: ["stores", search],
    queryFn: ({ pageParam }) =>
      search
        ? storeApi.search(pageParam, PAGE_SIZE, search)
        : storeApi.getAll(pageParam, PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPageParam + 1
        : undefined,
  });
}
