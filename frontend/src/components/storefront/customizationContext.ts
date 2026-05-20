import { createContext, useContext } from "react";
import type { StoreCustomization } from "@/lib/customization/types";

export const CustomizationContext = createContext<StoreCustomization | null>(
  null,
);

export function useCustomization(): StoreCustomization {
  const ctx = useContext(CustomizationContext);
  if (!ctx) {
    throw new Error(
      "useCustomization must be used inside <StoreThemeProvider>",
    );
  }
  return ctx;
}
