import { useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { type SortOption } from "@/api/product.api";
import {
  useStorePageDataBySlug,
  useStoreCategories,
  useStoreProducts,
} from "@/hooks/useStorePage";
import DefaultTemplate from "./store-templates/DefaultTemplate";
import MinimalTemplate from "./store-templates/MinimalTemplate";
import ModernTemplate from "./store-templates/ModernTemplate";
import ClassicTemplate from "./store-templates/ClassicTemplate";

const TEMPLATES = {
  DEFAULT: DefaultTemplate,
  MINIMAL: MinimalTemplate,
  MODERN: ModernTemplate,
  CLASSIC: ClassicTemplate,
} as const;

export default function StorePage() {
  const { slug } = useParams<{ slug: string }>();

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortOption>("newest");
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState<
    number[]
  >([]);

  const { data: store } = useStorePageDataBySlug(slug);
  const id = store?.id ?? 0;
  const { data: categories = [] } = useStoreCategories(id);
  const { data: result, isLoading: loading } = useStoreProducts({
    storeId: id,
    page,
    subcategoryIds: selectedSubcategoryIds,
    sort,
  });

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

  // Select template component based on store.template
  const templateType = store?.template ?? "DEFAULT";
  const TemplateComponent = TEMPLATES[templateType] ?? DefaultTemplate;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <TemplateComponent
        store={store}
        categories={categories}
        products={products}
        result={result}
        loading={loading}
        page={page}
        sort={sort}
        selectedSubcategory={selectedSubcategoryIds}
        onPageChange={setPage}
        onSortChange={handleSortChange}
        onSubcategoryChange={handleSubcategoryChange}
        onClearFilters={handleClearFilters}
      />
    </div>
  );
}
