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
  const logoUrl = store?.logoUrl ?? "/uploads/stores/no_img.jpg";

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
                  (e.target as HTMLImageElement).src =
                    "/uploads/stores/no_img.jpg";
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
      <div className="mx-auto max-w-6xl px-6 py-8 flex gap-8">
        {/* Sidebar - hidden on mobile */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-20 space-y-6 border rounded-lg p-4 bg-card">
            <div>
              <h3 className="font-semibold mb-3 text-sm uppercase tracking-wider">
                Categories
              </h3>
              {categories.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No categories available.
                </p>
              ) : (
                <div className="space-y-4">
                  {categories.map((cat) => (
                    <div key={cat.id}>
                      <p className="font-medium text-sm mb-2">{cat.name}</p>
                      <ul className="space-y-2 ml-2">
                        {cat.subcategories.map((sub: any) => (
                          <li key={sub.id} className="flex items-center gap-2">
                            <Checkbox
                              id={`sub-${sub.id}`}
                              checked={selectedSubcategory === sub.id}
                              onCheckedChange={() =>
                                onSubcategoryChange(
                                  selectedSubcategory === sub.id
                                    ? null
                                    : sub.id,
                                )
                              }
                            />
                            <label
                              htmlFor={`sub-${sub.id}`}
                              className="text-sm cursor-pointer select-none"
                            >
                              {sub.name}
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
              {selectedSubcategory && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={onClearFilters}
                  className="mt-4 p-0 h-auto text-xs"
                >
                  Clear all filters
                </Button>
              )}
            </div>
          </div>
        </aside>

        {/* Products */}
        <div className="flex-1 min-w-0">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
                No products found{selectedSubcategory ? " for this filter" : ""}
                .
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
