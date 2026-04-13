import { type SortOption } from "@/api/product.api";
import type { StorePageData } from "@/api/store.api";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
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
  categories: any[];
  products: any[];
  result: any;
  loading: boolean;
  page: number;
  sort: SortOption;
  selectedSubcategory: number | null;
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
  const logoUrl = store?.logoUrl ?? "/uploads/stores/no_img.jpg";

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      {/* Minimal header */}
      <div className="text-center mb-12">
        <div className="inline-block">
          <div className="h-16 w-16 mx-auto mb-4 overflow-hidden rounded-full bg-muted">
            <img
              src={logoUrl}
              alt={store?.name ?? "Store logo"}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "/uploads/stores/no_img.jpg";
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
      <div className="flex gap-8">
        {/* Sidebar - hidden on mobile */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-20 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Filter</h3>
              {selectedSubcategory && (
                <button
                  onClick={onClearFilters}
                  className="text-xs text-primary hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {categories.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No categories yet.
              </p>
            ) : (
              categories.map((cat) => (
                <div key={cat.id}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {cat.name}
                  </p>
                  <ul className="space-y-1.5">
                    {cat.subcategories.map((sub: any) => (
                      <li key={sub.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`sub-${sub.id}`}
                          checked={selectedSubcategory === sub.id}
                          onCheckedChange={() =>
                            onSubcategoryChange(
                              selectedSubcategory === sub.id ? null : sub.id,
                            )
                          }
                        />
                        <label
                          htmlFor={`sub-${sub.id}`}
                          className="text-sm cursor-pointer select-none leading-none"
                        >
                          {sub.name}
                        </label>
                      </li>
                    ))}
                  </ul>
                  <Separator className="mt-4" />
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Products */}
        <div className="flex-1 min-w-0">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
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
