import { type CSSProperties, type ReactNode } from "react";
import {
  FONT_STACK,
  RADIUS_PX,
  type StoreCustomization,
} from "@/lib/customization/types";
import { CustomizationContext } from "./customizationContext";

/**
 * Wraps the storefront and exposes (a) the customization JSON via context
 * and (b) a set of CSS variables on a root <div> so every nested component
 * can theme itself with `var(--store-primary)` etc.
 */
interface Props {
  customization: StoreCustomization;
  children: ReactNode;
  className?: string;
}

export default function StoreThemeProvider({
  customization,
  children,
  className,
}: Props) {
  const { theme } = customization;
  const cssVars = {
    "--store-primary": theme.primaryColor,
    "--store-radius": RADIUS_PX[theme.radius],
    "--store-font-heading": FONT_STACK[theme.fontHeading],
    "--store-font-body": FONT_STACK[theme.fontBody],
  } as CSSProperties;

  return (
    <CustomizationContext.Provider value={customization}>
      <div
        className={`store-root ${className ?? ""}`}
        style={{
          ...cssVars,
          fontFamily: "var(--store-font-body)",
        }}
      >
        {children}
      </div>
    </CustomizationContext.Provider>
  );
}
