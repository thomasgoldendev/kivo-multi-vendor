import { create } from "zustand";
import { categoryApi, type CategoryWithSubs } from "@/api/category.api";

interface CategoryState {
  categories: CategoryWithSubs[];
  loaded: boolean;
  load: () => void;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  loaded: false,
  load: () => {
    if (get().loaded) return;
    categoryApi
      .getNamesAndSubcategories()
      .then((categories) => set({ categories, loaded: true }))
      .catch(console.error);
  },
}));
