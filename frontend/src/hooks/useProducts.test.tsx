import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { productApi } from "@/api/product.api";
import { useProducts } from "./useProducts";

// useProducts picks a productApi method from its params; assert the routing.
vi.mock("@/api/product.api", () => ({
  productApi: {
    getAll: vi.fn(),
    getByCategory: vi.fn(),
    getByCategories: vi.fn(),
    getByCategoryAndSubcategory: vi.fn(),
  },
}));

const page = { data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } };
const getAll = productApi.getAll as unknown as Mock;
const getByCategory = productApi.getByCategory as unknown as Mock;
const getByCategories = productApi.getByCategories as unknown as Mock;
const getByCatSub = productApi.getByCategoryAndSubcategory as unknown as Mock;

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("useProducts", () => {
  beforeEach(() => {
    [getAll, getByCategory, getByCategories, getByCatSub].forEach((m) => {
      m.mockReset();
      m.mockResolvedValue(page);
    });
  });

  it("routes a non-empty multi-select to getByCategories", async () => {
    renderHook(
      () => useProducts({ categoryIds: [1, 2], subcategoryIds: [3], page: 1, sort: "newest" }),
      { wrapper },
    );
    await waitFor(() =>
      expect(getByCategories).toHaveBeenCalledWith([1, 2], [3], 1, 20, "newest"),
    );
    expect(getAll).not.toHaveBeenCalled();
  });

  it("falls back to getAll when the multi-select arrays are empty", async () => {
    renderHook(
      () => useProducts({ categoryIds: [], subcategoryIds: [], page: 2, sort: "price-asc" }),
      { wrapper },
    );
    await waitFor(() => expect(getAll).toHaveBeenCalledWith(2, 20, "price-asc"));
    expect(getByCategories).not.toHaveBeenCalled();
  });

  it("routes a legacy category + subcategory to getByCategoryAndSubcategory", async () => {
    renderHook(
      () => useProducts({ categoryId: 5, subcategoryId: 9, page: 1, sort: "newest" }),
      { wrapper },
    );
    await waitFor(() =>
      expect(getByCatSub).toHaveBeenCalledWith(5, 9, 1, 20, "newest"),
    );
  });

  it("routes a legacy category-only selection to getByCategory", async () => {
    renderHook(
      () => useProducts({ categoryId: 5, page: 1, sort: "newest" }),
      { wrapper },
    );
    await waitFor(() => expect(getByCategory).toHaveBeenCalledWith(5, 1, 20, "newest"));
    expect(getByCatSub).not.toHaveBeenCalled();
  });

  it("falls back to getAll when no category filter is given", async () => {
    renderHook(() => useProducts({ page: 1, sort: "newest" }), { wrapper });
    await waitFor(() => expect(getAll).toHaveBeenCalledWith(1, 20, "newest"));
  });
});
