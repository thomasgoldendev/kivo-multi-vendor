import { createContext, useContext } from "react";
import type { StorePageData } from "@/api/store.api";
import type { StoreCard, StoreCategory } from "@/api/product.api";

interface CraftEditorCtx {
  store: StorePageData;
  categories: StoreCategory[];
  products: StoreCard[];
}

export const CraftEditorContext = createContext<CraftEditorCtx | null>(null);

export function useCraftEditorCtx(): CraftEditorCtx {
  const ctx = useContext(CraftEditorContext);
  if (!ctx) throw new Error("useCraftEditorCtx must be used inside CraftEditorContext.Provider");
  return ctx;
}
