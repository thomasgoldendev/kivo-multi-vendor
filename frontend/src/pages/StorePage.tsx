import { useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { type SortOption } from "@/api/product.api";
import {
  useStorePageDataBySlug,
  useStoreCategories,
  useStoreProducts,
  useStoreCustomization,
  useStoreFeaturedProducts,
} from "@/hooks/useStorePage";
import UniversalTemplate from "./store-templates/UniversalTemplate";
import StoreThemeProvider from "@/components/storefront/StoreThemeProvider";
import { PRESETS } from "@/lib/customization/presets";
import { hydrateCustomization } from "@/lib/customization/hydrate";
import { findSection } from "@/lib/customization/sections";

export default function StorePage() {
  const { slug } = useParams<{ slug: string }>();

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortOption>("newest");
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState<
    number[]
  >([]);
  // Hardcoded bounds — fine for the PFE; future iteration can compute these
  // from a backend min/max aggregate over the store's products.
  const PRICE_BOUNDS = { min: 0, max: 500 };
  const [priceRange, setPriceRange] = useState<[number, number]>([
    PRICE_BOUNDS.min,
    PRICE_BOUNDS.max,
  ]);

  const { data: store } = useStorePageDataBySlug(slug);
  const id = store?.id ?? 0;
  const { data: categories = [] } = useStoreCategories(id);
  const { data: result, isLoading: loading } = useStoreProducts({
    storeId: id,
    page,
    subcategoryIds: selectedSubcategoryIds,
    sort,
    minPrice:
      priceRange[0] === PRICE_BOUNDS.min ? undefined : priceRange[0],
    maxPrice:
      priceRange[1] === PRICE_BOUNDS.max ? undefined : priceRange[1],
  });
  const { data: customization } = useStoreCustomization(slug);

  const handleSubcategoryChange = (subId: number | null) => {
    if (subId === null) {
      setSelectedSubcategoryIds([]);
    } else {
      setSelectedSubcategoryIds((prev) =>
        prev.includes(subId)
          ? prev.filter((id) => id !== subId)
          : [...prev, subId],
      );
    }
    setPage(1);
  };

  const handleClearFilters = () => {
    setSelectedSubcategoryIds([]);
    setPage(1);
  };

  const handleSortChange = (newSort: SortOption) => {
    setSort(newSort);
    setPage(1);
  };

  const products = result?.data ?? [];

  // Fall back to DEFAULT preset while the query is in-flight; hydrate any
  // legacy/partial JSON so missing fields don't break rendering.
  const effectiveCustomization = customization
    ? hydrateCustomization(customization)
    : PRESETS.DEFAULT;

  const featuredIds =
    findSection(effectiveCustomization, "featuredProducts")?.config
      .productIds ?? [];
  const { data: featuredProducts = [] } = useStoreFeaturedProducts(
    id,
    featuredIds,
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <StoreThemeProvider customization={effectiveCustomization}>
        <UniversalTemplate
          store={store}
          categories={categories}
          products={products}
          featuredProducts={featuredProducts}
          result={result}
          loading={loading}
          page={page}
          sort={sort}
          selectedSubcategory={selectedSubcategoryIds}
          onPageChange={setPage}
          onSortChange={handleSortChange}
          onSubcategoryChange={handleSubcategoryChange}
          onClearFilters={handleClearFilters}
          priceBounds={PRICE_BOUNDS}
          priceRange={priceRange}
          onPriceRangeChange={(r) => {
            setPriceRange(r);
            setPage(1);
          }}
        />
      </StoreThemeProvider>
    </div>
  );
}
