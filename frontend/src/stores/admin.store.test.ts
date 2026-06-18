import { describe, it, expect, beforeEach } from "vitest";
import { useAdminStore } from "./admin.store";

describe("useAdminStore", () => {
  beforeEach(() => {
    useAdminStore.setState({ activeTab: "products" });
  });

  it("defaults to the products tab", () => {
    expect(useAdminStore.getState().activeTab).toBe("products");
  });

  it("setActiveTab switches the active tab", () => {
    useAdminStore.getState().setActiveTab("orders");
    expect(useAdminStore.getState().activeTab).toBe("orders");
  });
});
