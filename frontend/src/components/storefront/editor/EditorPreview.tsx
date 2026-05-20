import { useState } from "react";
import { useStoreCategories, useStoreProducts } from "@/hooks/useStorePage";
import type { StorePageData } from "@/api/store.api";
import StoreThemeProvider from "@/components/storefront/StoreThemeProvider";
import UniversalTemplate from "@/pages/store-templates/UniversalTemplate";
import { useCustomizationEditor } from "@/stores/customization.editor.store";

interface Props {
  store: StorePageData;
}

/**
 * Mounts the real storefront inline, driven by the in-memory customization
 * staged in the editor store. Updates reactively without a save round-trip.
 */
export default function EditorPreview({ store }: Props) {
  const customization = useCustomizationEditor((s) => s.present);
  const { data: categories = [] } = useStoreCategories(store.id);
  const [page, setPage] = useState(1);
  const { data: result, isLoading } = useStoreProducts({
    storeId: store.id,
    page,
    sort: "newest",
  });

  if (!customization) return null;

  const products = result?.data ?? [];

  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      <StoreThemeProvider customization={customization}>
        <UniversalTemplate
          store={store}
          categories={categories}
          products={products}
          result={result}
          loading={isLoading}
          page={page}
          sort="newest"
          selectedSubcategory={[]}
          onPageChange={setPage}
          onSortChange={() => undefined}
          onSubcategoryChange={() => undefined}
          onClearFilters={() => undefined}
        />
      </StoreThemeProvider>
    </div>
  );
}
