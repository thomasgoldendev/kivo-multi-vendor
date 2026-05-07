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

export default function DefaultTemplate({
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
  const bannerUrl = store?.thumbnailUrl ?? store?.logoUrl ?? placeholderStore;
  const logoUrl = store?.logoUrl ?? placeholderStore;

  return (
    <>
      {/* Banner */}
      <div className="relative h-72 w-full overflow-hidden bg-muted">
        <img
          src={bannerUrl}
          alt={store?.name ?? "Store banner"}
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = placeholderStore;
          }}
        />
        <div className="absolute inset-0 bg-black/30" />
      </div>

      {/* Store identity */}
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex items-end gap-5 pt-5 pb-6">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-background shadow-md bg-muted -mt-10">
            <img
              src={logoUrl}
              alt={store?.name ?? "Store logo"}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = placeholderStore;
              }}
            />
          </div>
          <div className="pb-1">
            {store ? (
              <>
                <h1 className="text-2xl font-bold">{store.name}</h1>
                {store.description && (
                  <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                    {store.description}
                  </p>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <div className="h-6 w-48 animate-pulse rounded bg-muted" />
                <div className="h-4 w-80 animate-pulse rounded bg-muted" />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t" />

      {/* Main content: sidebar + products */}
      <div className="flex">
        <StoreFilterSidebar
          categories={categories}
          selectedSubcategory={selectedSubcategory}
          onSubcategoryChange={onSubcategoryChange}
          onClearFilters={onClearFilters}
          className="w-56"
        />

        {/* Products section */}
        <div className="flex-1 min-w-0 px-6 py-8">
          {/* Toolbar */}
          <div className="mb-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {result
                ? `Showing ${Math.min((page - 1) * 20 + 1, result.meta.total)}–${Math.min(page * 20, result.meta.total)} of ${result.meta.total} products`
                : "Loading…"}
            </p>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Sort by:</span>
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
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-square animate-pulse rounded-xl bg-muted" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-24 text-center text-muted-foreground">
              No products found
              {selectedSubcategory.length > 0 ? " for this filter" : ""}.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {result && result.meta.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
              >
                ‹
              </Button>
              {Array.from({ length: result.meta.totalPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 ||
                    p === result.meta.totalPages ||
                    Math.abs(p - page) <= 1,
                )
                .reduce<(number | "…")[]>((acc, p, i, arr) => {
                  if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("…");
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) =>
                  p === "…" ? (
                    <span
                      key={`ellipsis-${i}`}
                      className="px-1 text-sm text-muted-foreground"
                    >
                      …
                    </span>
                  ) : (
                    <Button
                      key={p}
                      variant={p === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => onPageChange(p as number)}
                    >
                      {p}
                    </Button>
                  ),
                )}
              <Button
                variant="outline"
                size="sm"
                disabled={page === result.meta.totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                ›
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
