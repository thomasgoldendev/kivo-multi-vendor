import { describe, it, expect, beforeEach } from "vitest";
import { useCartStore, type CartItem } from "./cart.store";

const baseItem = (overrides: Partial<Omit<CartItem, "quantity">> = {}) => ({
  id: 1,
  name: "Mug",
  displayPrice: 19.99,
  salePrice: null,
  stock: 5,
  thumbnailUrl: null,
  storeId: 10,
  storeName: "Shop",
  subcategoryName: null,
  ...overrides,
});

describe("useCartStore", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    localStorage.clear();
  });

  it("adds a new item with default quantity = 1", () => {
    useCartStore.getState().addItem(baseItem());
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe(1);
    expect(items[0].quantity).toBe(1);
  });

  it("adds a new item with explicit quantity", () => {
    useCartStore.getState().addItem(baseItem(), 3);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it("merges quantity onto an existing item when added again", () => {
    useCartStore.getState().addItem(baseItem(), 2);
    useCartStore.getState().addItem(baseItem(), 2);
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(4);
  });

  it("caps the merged quantity at the item stock", () => {
    useCartStore.getState().addItem(baseItem({ stock: 5 }), 3);
    useCartStore.getState().addItem(baseItem({ stock: 5 }), 10);
    expect(useCartStore.getState().items[0].quantity).toBe(5);
  });

  it("removes an item by id", () => {
    useCartStore.getState().addItem(baseItem({ id: 1 }));
    useCartStore.getState().addItem(baseItem({ id: 2, name: "Hat" }));
    useCartStore.getState().removeItem(1);
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe(2);
  });

  it("updateQuantity to 0 (or below) removes the item", () => {
    useCartStore.getState().addItem(baseItem(), 3);
    useCartStore.getState().updateQuantity(1, 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("updateQuantity above stock is clamped to stock", () => {
    useCartStore.getState().addItem(baseItem({ stock: 5 }));
    useCartStore.getState().updateQuantity(1, 999);
    expect(useCartStore.getState().items[0].quantity).toBe(5);
  });

  it("clearCart removes every item", () => {
    useCartStore.getState().addItem(baseItem({ id: 1 }));
    useCartStore.getState().addItem(baseItem({ id: 2 }));
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().items).toEqual([]);
  });

  it("keeps items from different stores in the same cart", () => {
    useCartStore.getState().addItem(baseItem({ id: 1, storeId: 10 }));
    useCartStore.getState().addItem(baseItem({ id: 2, storeId: 20 }));
    const items = useCartStore.getState().items;
    expect(items.map((i) => i.storeId)).toEqual([10, 20]);
  });
});
