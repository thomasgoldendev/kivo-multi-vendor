import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  id: number;
  name: string;
  displayPrice: number;
  salePrice: number | null;
  stock: number;
  thumbnailUrl: string | null;
  storeId: number | null;
  storeName: string | null;
  subcategoryName: string | null;
  quantity: number;
};

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item, quantity = 1) => {
        const existing = get().items.find((i) => i.id === item.id);
        if (existing) {
          set((s) => ({
            items: s.items.map((i) =>
              i.id === item.id
                ? {
                    ...i,
                    quantity: Math.min(i.quantity + quantity, i.stock),
                  }
                : i,
            ),
          }));
        } else {
          set((s) => ({ items: [...s.items, { ...item, quantity }] }));
        }
      },

      removeItem: (id) =>
        set((s) => ({ items: s.items.filter((i) => i.id !== id) })),

      updateQuantity: (id, quantity) => {
        if (quantity < 1) {
          set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
          return;
        }
        set((s) => ({
          items: s.items.map((i) =>
            i.id === id ? { ...i, quantity: Math.min(quantity, i.stock) } : i,
          ),
        }));
      },

      clearCart: () => set({ items: [] }),
    }),
    { name: "cheebo-cart" },
  ),
);
