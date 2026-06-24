import { useNode } from "@craftjs/core";
import { ChevronRight } from "lucide-react";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { findSection } from "@/lib/customization/sections";
import { LOGO_SIZE_PX } from "@/lib/customization/types";
import { placeholderStore } from "@/constants/placeholders";
import { useCraftEditorCtx } from "../CraftEditorContext";
import HeaderForm from "../../editor/HeaderForm";

export function CraftHeaderNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const header = useCustomizationEditor((s) => s.present?.header);
  const bannerSection = useCustomizationEditor((s) =>
    findSection(s.present, "banner"),
  );
  const { store } = useCraftEditorCtx();

  if (!header) return null;

  const logoUrl = store.logoUrl ?? placeholderStore;

  return (
    <div
      ref={(el) => { if (el) connect(el); }}
      data-section="Header"
      className={`relative cursor-pointer transition-all ${
        isSelected ? "ring-2 ring-blue-500 ring-offset-1" : "hover:ring-1 hover:ring-blue-300"
      }`}
      style={{
        background: header.background === "transparent" ? undefined : header.background,
      }}
      title="Click to edit Header"
    >
      {header.showBreadcrumbs && (
        <nav className="mx-auto max-w-6xl px-6 pt-3">
          <ol className="flex items-center gap-1 text-xs text-muted-foreground">
            <li className="hover:text-foreground cursor-pointer">Home</li>
            <li><ChevronRight className="h-3 w-3" /></li>
            <li className="hover:text-foreground cursor-pointer">Stores</li>
            <li><ChevronRight className="h-3 w-3" /></li>
            <li className="font-medium truncate max-w-50" style={{ color: "var(--store-primary)" }}>
              {store.name}
            </li>
          </ol>
        </nav>
      )}
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex items-end gap-5 pt-5 pb-6">
          {header.showLogo && (
            <div
              className={`shrink-0 overflow-hidden border-4 border-background shadow-md bg-muted ${LOGO_SIZE_PX[header.logoSize]} ${bannerSection?.enabled ? "-mt-10" : ""}`}
              style={{ borderRadius: "var(--store-radius)" }}
            >
              <img
                src={logoUrl}
                alt={store.name}
                className="h-full w-full object-cover"
                onError={(e) => { (e.target as HTMLImageElement).src = placeholderStore; }}
              />
            </div>
          )}
          <div className="pb-1">
            <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--store-font-heading)" }}>
              {store.name}
            </h1>
            {store.description && (
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">{store.description}</p>
            )}
          </div>
        </div>
      </div>
      {isSelected && (
        <div className="absolute top-1 left-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Header
        </div>
      )}
    </div>
  );
}

CraftHeaderNode.craft = {
  displayName: "Header",
  related: { settings: HeaderForm },
};
