import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { storeApi } from "@/api/store.api";
import { useStores } from "./useStores";

vi.mock("@/api/store.api", () => ({
  storeApi: { getAll: vi.fn(), search: vi.fn() },
}));

const getAll = storeApi.getAll as unknown as Mock;
const search = storeApi.search as unknown as Mock;

const pageWith = (page: number, totalPages: number) => ({
  data: [],
  meta: { total: 0, page, limit: 6, totalPages },
});

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("useStores", () => {
  beforeEach(() => {
    getAll.mockReset();
    search.mockReset();
  });

  it("fetches the first page of all stores when there is no search term", async () => {
    getAll.mockResolvedValue(pageWith(1, 1));
    const { result } = renderHook(() => useStores(""), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAll).toHaveBeenCalledWith(1, 6);
    expect(search).not.toHaveBeenCalled();
  });

  it("uses the search endpoint when a search term is given", async () => {
    search.mockResolvedValue(pageWith(1, 1));
    const { result } = renderHook(() => useStores("mugs"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(search).toHaveBeenCalledWith(1, 6, "mugs");
    expect(getAll).not.toHaveBeenCalled();
  });

  it("exposes a next page while more pages remain", async () => {
    getAll.mockResolvedValue(pageWith(1, 3));
    const { result } = renderHook(() => useStores(""), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
  });

  it("reports no next page once the last page is reached", async () => {
    getAll.mockResolvedValue(pageWith(1, 1));
    const { result } = renderHook(() => useStores(""), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(false);
  });
});
