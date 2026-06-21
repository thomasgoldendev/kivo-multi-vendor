import { create } from "zustand";

type AdminTab =
  | "categories"
  | "subcategories"
  | "products"
  | "product-tags"
  | "verification"
  | "stores"
  | "users"
  | "store-status-logs"
  | "orders"
  | "home-page"
  | "analytics"
  | "store-analytics"
  | "settings"
  | "customize"
  | "sale"
  | "profile"
  | "my-purchases";

interface AdminState {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  activeTab: "products",
  setActiveTab: (tab) => set({ activeTab: tab }),
}));

export type { AdminTab };
