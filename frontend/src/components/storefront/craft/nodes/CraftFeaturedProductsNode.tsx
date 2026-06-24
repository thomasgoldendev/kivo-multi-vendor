import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { findSection } from "@/lib/customization/sections";
import ProductCard from "@/components/ProductCard";
import { useCraftEditorCtx } from "../CraftEditorContext";
import FeaturedProductsForm from "../../editor/FeaturedProductsForm";

export function CraftFeaturedProductsNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const section = useCustomizationEditor((s) =>
    findSection(s.present, "featuredProducts"),
  );
  const { products } = useCraftEditorCtx();

  // No featured-products section in the customization — nothing on the canvas.
  if (!section) return null;

  const config = section.config;
  const picked = config.productIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is (typeof products)[number] => p != null);

  const containerClass =
    config.layout === "carousel"
      ? "flex gap-4 overflow-x-auto pb-2"
      : config.layout === "spotlight"
        ? "grid gap-5 grid-cols-1 sm:grid-cols-2"
        : "grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  const cardClass =
    config.cardStyle === "elevated"
      ? "group flex flex-col rounded-[var(--store-radius)] bg-card overflow-hidden shadow-md"
      : config.cardStyle === "outline"
        ? "group flex flex-col rounded-[var(--store-radius)] border-2 bg-card overflow-hidden"
        : "group flex flex-col bg-card overflow-hidden";

  return (
    <div
      ref={(el) => {
        if (el) connect(el);
      }}
      data-section="Featured Products"
      className={`relative cursor-pointer transition-all ${
        isSelected
          ? "ring-2 ring-blue-500 ring-offset-1"
          : "hover:ring-1 hover:ring-blue-300"
      }`}
      title="Click to edit Featured Products"
    >
      {!section.enabled ? (
        <div className="flex h-16 items-center justify-center border border-dashed bg-muted/30 text-xs text-muted-foreground">
          Featured products hidden — click to enable
        </div>
      ) : (
        <div className="px-6 py-8">
          {config.heading && (
            <h2 className="mb-4 text-xl font-bold">{config.heading}</h2>
          )}
          {picked.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
              Pick products to feature in the settings panel
            </div>
          ) : (
            <div className={containerClass}>
              {picked.map((p) => (
                <div
                  key={p.id}
                  className={`relative ${
                    config.layout === "carousel" ? "w-48 shrink-0" : ""
                  }`}
                >
                  {config.accentBadge && (
                    <span className="absolute left-2 top-2 z-10 rounded-full bg-[var(--store-primary)] px-2 py-0.5 text-[10px] font-semibold text-white">
                      {config.badgeLabel}
                    </span>
                  )}
                  <ProductCard product={p} className={cardClass} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {isSelected && (
        <div className="absolute left-1 top-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Featured Products
        </div>
      )}
    </div>
  );
}

CraftFeaturedProductsNode.craft = {
  displayName: "Featured Products",
  related: { settings: FeaturedProductsForm },
};
