import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { findSection } from "@/lib/customization/sections";
import { BANNER_HEIGHT_CLASS, FONT_STACK } from "@/lib/customization/types";
import { placeholderStore } from "@/constants/placeholders";
import { useCraftEditorCtx } from "../CraftEditorContext";
import BannerForm from "../../editor/BannerForm";

export function CraftBannerNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const bannerSection = useCustomizationEditor((s) =>
    findSection(s.present, "banner"),
  );
  const { store } = useCraftEditorCtx();

  if (!bannerSection) return null;

  const banner = { ...bannerSection.config, enabled: bannerSection.enabled };

  const bannerImg =
    banner.imageUrl ?? store.thumbnailUrl ?? store.logoUrl ?? placeholderStore;
  const overlayClass =
    banner.overlay === "dark"
      ? "bg-black/40"
      : banner.overlay === "light"
        ? "bg-white/40"
        : "";

  return (
    <div
      ref={(el) => { if (el) connect(el); }}
      data-section="Banner"
      className={`relative cursor-pointer transition-all ${
        isSelected ? "ring-2 ring-blue-500 ring-offset-1" : "hover:ring-1 hover:ring-blue-300"
      }`}
      title="Click to edit Banner"
    >
      {!banner.enabled ? (
        <div className="flex h-16 items-center justify-center bg-muted/30 text-xs text-muted-foreground border border-dashed">
          Banner hidden — click to enable
        </div>
      ) : (
        <div className={`relative w-full overflow-hidden bg-muted ${BANNER_HEIGHT_CLASS[banner.height]}`}>
          <img
            src={bannerImg}
            alt={store.name}
            className="h-full w-full object-cover"
            onError={(e) => { (e.target as HTMLImageElement).src = placeholderStore; }}
          />
          {overlayClass && <div className={`absolute inset-0 ${overlayClass}`} />}
          {banner.heading && (
            <div
              className={`absolute inset-0 flex items-center px-8 ${
                banner.align === "left" ? "justify-start" : banner.align === "right" ? "justify-end" : "justify-center"
              }`}
            >
              <h2
                className="text-3xl font-bold drop-shadow-md"
                style={{ fontFamily: FONT_STACK[banner.headingFont], color: banner.headingColor }}
              >
                {banner.heading}
              </h2>
            </div>
          )}
        </div>
      )}
      {isSelected && (
        <div className="absolute top-1 left-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Banner
        </div>
      )}
    </div>
  );
}

CraftBannerNode.craft = {
  displayName: "Banner",
  related: { settings: BannerForm },
};
