import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import { categoryApi } from "@/api/category.api";
import { useCategoryStore } from "./category.store";

vi.mock("@/api/category.api", () => ({
  categoryApi: { getNamesAndSubcategories: vi.fn() },
}));

const getMock = categoryApi.getNamesAndSubcategories as unknown as Mock;

describe("useCategoryStore", () => {
  beforeEach(() => {
    useCategoryStore.setState({ categories: [], loaded: false });
    getMock.mockReset();
  });

  it("load() fetches categories and marks the store loaded", async () => {
    getMock.mockResolvedValue([{ id: 1, name: "Pets", subcategories: [] }]);
    useCategoryStore.getState().load();
    await vi.waitFor(() => {
      expect(useCategoryStore.getState().loaded).toBe(true);
    });
    expect(useCategoryStore.getState().categories).toHaveLength(1);
    expect(getMock).toHaveBeenCalledTimes(1);
  });

  it("load() is a no-op once the store is already loaded", () => {
    useCategoryStore.setState({ categories: [], loaded: true });
    useCategoryStore.getState().load();
    expect(getMock).not.toHaveBeenCalled();
  });

  it("load() swallows fetch errors and leaves the store unloaded", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    getMock.mockRejectedValue(new Error("network"));
    useCategoryStore.getState().load();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(useCategoryStore.getState().loaded).toBe(false);
    errSpy.mockRestore();
  });
});
