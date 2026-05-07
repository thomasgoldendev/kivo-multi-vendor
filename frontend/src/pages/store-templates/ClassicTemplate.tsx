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

export default function ClassicTemplate({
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
    <>
      {/* Classic header with logo and description */}
      <div className="border-b bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="flex items-center gap-6">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-background shadow-sm">
              <img
                src={logoUrl}
                alt={store?.name ?? "Store logo"}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = placeholderStore;
                }}
              />
            </div>
            <div>
              {store ? (
                <>
                  <h1 className="text-3xl font-bold">{store.name}</h1>
                  {store.description && (
                    <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                      {store.description}
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  <div className="h-8 w-48 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-96 animate-pulse rounded bg-muted" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="mx-auto max-w-6xl px-6 py-3 border-b">
        <div className="text-sm text-muted-foreground">
          Home / Stores / {store?.name || "Loading..."}
        </div>
      </div>

      {/* Main content */}
      <div className="flex py-8">
        <StoreFilterSidebar
          categories={categories}
          selectedSubcategory={selectedSubcategory}
          onSubcategoryChange={onSubcategoryChange}
          onClearFilters={onClearFilters}
          variant="card"
          className="w-64"
        />

        {/* Products */}
        <div className="flex-1 min-w-0 px-6">
          {/* Toolbar */}
          <div className="mb-6 p-4 border rounded-lg bg-card flex items-center justify-between">
            <p className="text-sm font-medium">
              {result
                ? `${result.meta.total} product${result.meta.total !== 1 ? "s" : ""} found`
                : "Loading…"}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Sort:</span>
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
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="border rounded-lg p-4 space-y-3">
                  <div className="aspect-square animate-pulse rounded bg-muted" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-24 text-center border rounded-lg bg-muted/30">
              <p className="text-muted-foreground">
                No products found
                {selectedSubcategory.length > 0 ? " for this filter" : ""}.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {result && result.meta.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2 border-t pt-8">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
              >
                « Previous
              </Button>
              {Array.from({ length: result.meta.totalPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 ||
                    p === result.meta.totalPages ||
                    Math.abs(p - page) <= 1,
                )
                .map((p) => (
                  <Button
                    key={p}
                    variant={p === page ? "default" : "outline"}
                    size="sm"
                    onClick={() => onPageChange(p as number)}
                  >
                    {p}
                  </Button>
                ))}
              <Button
                variant="outline"
                size="sm"
                disabled={page === result.meta.totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                Next »
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
