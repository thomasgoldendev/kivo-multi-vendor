import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { type SortOption } from "@/api/product.api";
import { useCategoryStore } from "@/stores/category.store";
import { useProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import ProductCard from "@/components/ProductCard";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SlidersHorizontalIcon, PackageSearchIcon } from "lucide-react";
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

type Filter = { categoryIds: number[]; subcategoryIds: number[] };

export default function ProductsPage() {
  const [searchParams] = useSearchParams();
  const categories = useCategoryStore((s) => s.categories);
  const loadCategories = useCategoryStore((s) => s.load);
  const [filter, setFilter] = useState<Filter>(() => {
    const catId = searchParams.get("categoryId");
    const subId = searchParams.get("subcategoryId");
    return {
      categoryIds: catId ? [Number(catId)] : [],
      subcategoryIds: subId ? [Number(subId)] : [],
    };
  });
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortOption>("newest");

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const catId = searchParams.get("categoryId");
    const subId = searchParams.get("subcategoryId");
    // Resync the local filter from the URL query params (an external system)
    // when the user navigates, e.g. clicking a category link elsewhere.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFilter({
      categoryIds: catId ? [Number(catId)] : [],
      subcategoryIds: subId ? [Number(subId)] : [],
    });
    setPage(1);
  }, [searchParams]);

  const { data: result, isLoading: loading } = useProducts({
    categoryIds: filter.categoryIds,
    subcategoryIds: filter.subcategoryIds,
    page,
    sort,
  });

  const toggleCategory = (catId: number) => {
    setFilter((prev) => {
      const already = prev.categoryIds.includes(catId);
      const newCatIds = already
        ? prev.categoryIds.filter((id) => id !== catId)
        : [...prev.categoryIds, catId];
      // Remove subcategories that belong to deselected category
      const cat = categories.find((c) => c.id === catId);
      const subIdsOfCat = cat ? cat.subcategories.map((s: { id: number }) => s.id) : [];
      const newSubIds = already
        ? prev.subcategoryIds.filter((id) => !subIdsOfCat.includes(id))
        : prev.subcategoryIds;
      return { categoryIds: newCatIds, subcategoryIds: newSubIds };
    });
    setPage(1);
  };

  const toggleSubcategory = (subId: number, parentCatId: number) => {
    setFilter((prev) => {
      const alreadySub = prev.subcategoryIds.includes(subId);
      const newSubIds = alreadySub
        ? prev.subcategoryIds.filter((id) => id !== subId)
        : [...prev.subcategoryIds, subId];
      // Auto-select parent category when a sub is selected
      const newCatIds =
        !alreadySub && !prev.categoryIds.includes(parentCatId)
          ? [...prev.categoryIds, parentCatId]
          : prev.categoryIds;
      return { categoryIds: newCatIds, subcategoryIds: newSubIds };
    });
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilter({ categoryIds: [], subcategoryIds: [] });
    setPage(1);
  };

  const products = result?.data ?? [];
  const activeFilterCount =
    filter.categoryIds.length + filter.subcategoryIds.length;
  const hasFilter = activeFilterCount > 0;

  const filterContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Category</h3>
        {hasFilter && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="rounded text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Clear all
          </button>
        )}
      </div>

      {categories.length === 0 ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="ml-5 h-3 w-1/2" />
              <Skeleton className="ml-5 h-3 w-2/5" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {categories.map((cat) => (
            <div key={cat.id}>
              {/* Category row */}
              <div className="mb-2 flex items-center gap-2">
                <Checkbox
                  id={`cat-${cat.id}`}
                  checked={filter.categoryIds.includes(cat.id)}
                  onCheckedChange={() => toggleCategory(cat.id)}
                />
                <label
                  htmlFor={`cat-${cat.id}`}
                  className="cursor-pointer select-none text-sm font-medium text-foreground"
                >
                  {cat.name}
                </label>
              </div>

              {/* Subcategories */}
              {cat.subcategories.length > 0 && (
                <ul className="mb-2 ml-5 space-y-1.5">
                  {cat.subcategories.map((sub: { id: number; name: string }) => (
                    <li key={sub.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`sub-${sub.id}`}
                        checked={filter.subcategoryIds.includes(sub.id)}
                        onCheckedChange={() => toggleSubcategory(sub.id, cat.id)}
                      />
                      <label
                        htmlFor={`sub-${sub.id}`}
                        className="cursor-pointer select-none text-sm leading-none text-muted-foreground"
                      >
                        {sub.name}
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              <Separator className="mt-2" />
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Page header */}
      <div className="border-b bg-muted/30">
        <div className="px-6 py-8 lg:ml-56">
          <h1 className="text-3xl font-bold tracking-tight">All products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse our full catalog of curated products.
          </p>
        </div>
      </div>

      {/* Main: sidebar + grid */}
      <div className="flex">
        {/* Filter Sidebar (desktop) */}
        <aside className="hidden w-56 shrink-0 border-r bg-background lg:block">
          <div className="px-4 py-6">{filterContent}</div>
        </aside>

        {/* Products section */}
        <div className="min-w-0 flex-1 px-6 py-8">
          {/* Toolbar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* Mobile filter trigger */}
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="lg:hidden"
                  >
                    <SlidersHorizontalIcon
                      className="mr-2 h-4 w-4"
                      aria-hidden="true"
                    />
                    Filters
                    {hasFilter && (
                      <Badge variant="secondary" className="ml-2">
                        {activeFilterCount}
                      </Badge>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72">
                  <SheetHeader>
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <div className="overflow-y-auto px-4 pb-6">
                    {filterContent}
                  </div>
                </SheetContent>
              </Sheet>

              <p className="text-sm text-muted-foreground" aria-live="polite">
                {result
                  ? `Showing ${Math.min((page - 1) * 20 + 1, result.meta.total)}–${Math.min(page * 20, result.meta.total)} of ${result.meta.total} products`
                  : "Loading…"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Sort by</span>
              <Select
                value={sort}
                onValueChange={(v) => {
                  setSort(v as SortOption);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-44" aria-label="Sort products">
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
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <Empty className="border-0 py-20">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <PackageSearchIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>
                  {hasFilter
                    ? "No products match these filters"
                    : "No products yet"}
                </EmptyTitle>
                <EmptyDescription>
                  {hasFilter
                    ? "Try removing a filter to see more of the catalog."
                    : "Check back soon — new products are added regularly."}
                </EmptyDescription>
              </EmptyHeader>
              {hasFilter && (
                <EmptyContent>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClearFilters}
                  >
                    Clear all filters
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  href={`/product/${product.id}`}
                  storeName={product.store?.name}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {result && result.meta.totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-10 flex items-center justify-center gap-2"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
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
                      aria-hidden="true"
                      className="px-1 text-sm text-muted-foreground"
                    >
                      …
                    </span>
                  ) : (
                    <Button
                      key={p}
                      type="button"
                      size="sm"
                      variant={p === page ? "default" : "outline"}
                      aria-label={`Page ${p}`}
                      aria-current={p === page ? "page" : undefined}
                      onClick={() => setPage(p as number)}
                    >
                      {p}
                    </Button>
                  ),
                )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Next page"
                disabled={page === result.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                ›
              </Button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
