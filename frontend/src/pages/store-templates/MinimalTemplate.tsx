import { type SortOption, type StoreCategory, type StoreCard } from "@/api/product.api";
import type { StorePageData } from "@/api/store.api";
import type { PaginatedResult } from "@/types";
import ProductCard from "@/components/ProductCard";
import { placeholderStore } from "@/constants/placeholders";
import { Button } from "@/components/ui/button";
import StoreFilterSidebar from "@/components/StoreFilterSidebar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

interface TemplateProps {
  store: StorePageData | undefined;
  categories: StoreCategory[];
  products: StoreCard[];
  result: PaginatedResult<StoreCard> | undefined;
  loading: boolean;
  page: number;
  sort: SortOption;
  selectedSubcategory: number[];
  onPageChange: (page: number) => void;
  onSortChange: (sort: SortOption) => void;
  onSubcategoryChange: (subId: number | null) => void;
  onClearFilters: () => void;
}

export default function MinimalTemplate({
  store,
  categories,
  products,
  result,
  loading,
  page,
  sort,
  selectedSubcategory,
  onPageChange,
  onSortChange,
  onSubcategoryChange,
  onClearFilters,
}: TemplateProps) {
  const logoUrl = store?.logoUrl ?? placeholderStore;

  return (
    <div>
      {/* Minimal header */}
      <div className="text-center mb-12 pt-12">
        <div className="inline-block">
          <div className="h-16 w-16 mx-auto mb-4 overflow-hidden rounded-full bg-muted">
            <img
              src={logoUrl}
              alt={store?.name ?? "Store logo"}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = placeholderStore;
              }}
            />
          </div>
          {store ? (
            <>
              <h1 className="text-3xl font-light tracking-tight">
                {store.name}
              </h1>
              {store.description && (
                <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
                  {store.description}
                </p>
              )}
            </>
          ) : (
            <div className="space-y-2">
              <div className="h-8 w-48 mx-auto animate-pulse rounded bg-muted" />
              <div className="h-4 w-64 mx-auto animate-pulse rounded bg-muted" />
            </div>
          )}
        </div>
      </div>

      {/* Content with sidebar */}
      <div className="flex">
        <StoreFilterSidebar
          categories={categories}
          selectedSubcategory={selectedSubcategory}
          onSubcategoryChange={onSubcategoryChange}
          onClearFilters={onClearFilters}
          className="w-56"
        />

        {/* Products */}
        <div className="flex-1 min-w-0 px-6">
          {/* Toolbar */}
          <div className="mb-8 flex items-center justify-between border-b pb-4">
            <p className="text-sm text-muted-foreground">
              {result ? `${result.meta.total} products` : "Loading…"}
            </p>
            <Select
              value={sort}
              onValueChange={(v) => onSortChange(v as SortOption)}
            >
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Products List View */}
          {loading ? (
            <div className="space-y-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-4 border-b pb-6">
                  <div className="h-32 w-32 shrink-0 animate-pulse rounded bg-muted" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                    <div className="h-4 w-full animate-pulse rounded bg-muted" />
                    <div className="h-4 w-1/4 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-24 text-center text-muted-foreground">
              No products found.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {result && result.meta.totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground mx-4">
                Page {page} of {result.meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page === result.meta.totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
