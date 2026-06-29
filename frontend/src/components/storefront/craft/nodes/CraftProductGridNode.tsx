import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { findSection } from "@/lib/customization/sections";
import { GRID_COLS_CLASS, SIDEBAR_WIDTH_CLASS } from "@/lib/customization/types";
import ProductCard from "@/components/ProductCard";
import StoreFilterSidebar from "@/components/StoreFilterSidebar";
import { useCraftEditorCtx } from "../CraftEditorContext";
import { MOCK_PRODUCTS } from "../mockEditorData";
import ProductGridForm from "../../editor/ProductGridForm";

const MOCK_PRICE_BOUNDS = { min: 0, max: 500 };
const MOCK_PRICE_RANGE: [number, number] = [0, 500];

export function CraftProductGridNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const gridSection = useCustomizationEditor((s) =>
    findSection(s.present, "productGrid"),
  );
  const sidebar = useCustomizationEditor((s) => s.present?.sidebar);
  const { products, categories } = useCraftEditorCtx();
  // Real catalog when the store has products; otherwise sample items so the
  // grid styling still previews nicely for a brand-new (empty) store.
  const previewProducts = products.length > 0 ? products : MOCK_PRODUCTS;

  if (!gridSection) return null;

  const productGrid = gridSection.config;

  const cardClass =
    productGrid.cardStyle === "flat"
      ? "group flex flex-col bg-card overflow-hidden hover:opacity-90 transition"
      : productGrid.cardStyle === "border"
        ? "group flex flex-col rounded-[var(--store-radius)] border bg-card overflow-hidden hover:border-[var(--store-primary)] transition-colors"
        : "group flex flex-col rounded-[var(--store-radius)] bg-card overflow-hidden shadow-md hover:shadow-lg transition-shadow";

  return (
    <div
      ref={(el) => { if (el) connect(el); }}
      data-section="Product Grid"
      className={`relative flex cursor-pointer transition-all ${
        isSelected ? "ring-2 ring-blue-500 ring-offset-1" : "hover:ring-1 hover:ring-blue-300"
      }`}
      title="Click to edit Product Grid"
    >
      {/* Real sidebar — respects all sidebar config options */}
      {sidebar?.enabled && (
        <div
          className={`${SIDEBAR_WIDTH_CLASS[sidebar.width]} shrink-0`}
          style={{ background: sidebar.background, color: sidebar.textColor }}
        >
          <StoreFilterSidebar
            categories={categories}
            selectedSubcategory={[]}
            onSubcategoryChange={() => undefined}
            onClearFilters={() => undefined}
            filterMode={sidebar.filterMode}
            innerBackground={sidebar.innerBackground}
            showCategoryCounts={sidebar.showCategoryCounts}
            showPriceRange={sidebar.showPriceRange}
            priceBounds={MOCK_PRICE_BOUNDS}
            priceRange={MOCK_PRICE_RANGE}
            onPriceRangeChange={() => undefined}
          />
        </div>
      )}

      {/* Product grid */}
      <div
        className="flex-1 min-w-0 px-6 py-8"
        style={
          productGrid.background === "transparent" ? undefined : { background: productGrid.background }
        }
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {previewProducts.length > 0
              ? `${previewProducts.length} products`
              : "No products yet"}
          </p>
        </div>
        {previewProducts.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted-foreground border border-dashed rounded-lg">
            Products will appear here
          </div>
        ) : (
          <div className={`grid gap-5 ${GRID_COLS_CLASS[productGrid.columns]}`}>
            {previewProducts.slice(0, productGrid.columns * 2).map((p) => (
              <ProductCard key={p.id} product={p} className={cardClass} />
            ))}
          </div>
        )}
      </div>

      {isSelected && (
        <div className="absolute top-1 left-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Product Grid
        </div>
      )}
    </div>
  );
}

CraftProductGridNode.craft = {
  displayName: "Product Grid",
  related: { settings: ProductGridForm },
};
