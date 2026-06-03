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
  const hasFilter =
    filter.categoryIds.length > 0 || filter.subcategoryIds.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Page header */}
      <div className="border-b bg-muted/30">
        <div className="lg:ml-56 px-6 py-8">
          <h1 className="text-3xl font-bold">All Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse our full catalog of curated products.
          </p>
        </div>
      </div>

      {/* Main: sidebar + grid */}
      <div className="flex">
        {/* Filter Sidebar */}
        <aside className="hidden lg:block w-56 shrink-0 border-r bg-background">
          <div className="px-4 py-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Category</h3>
              {hasFilter && (
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-primary hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {categories.length === 0 ? (
              <p className="text-xs text-muted-foreground">Loading…</p>
            ) : (
              categories.map((cat) => (
                <div key={cat.id}>
                  {/* Category row */}
                  <div className="flex items-center gap-2 mb-2">
                    <Checkbox
                      id={`cat-${cat.id}`}
                      checked={filter.categoryIds.includes(cat.id)}
                      onCheckedChange={() => toggleCategory(cat.id)}
                    />
                    <label
                      htmlFor={`cat-${cat.id}`}
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer select-none"
                    >
                      {cat.name}
                    </label>
                  </div>

                  {/* Subcategories */}
                  {cat.subcategories.length > 0 && (
                    <ul className="ml-5 space-y-1.5 mb-2">
                      {cat.subcategories.map((sub: { id: number; name: string }) => (
                        <li key={sub.id} className="flex items-center gap-2">
                          <Checkbox
                            id={`sub-${sub.id}`}
                            checked={filter.subcategoryIds.includes(sub.id)}
                            onCheckedChange={() =>
                              toggleSubcategory(sub.id, cat.id)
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
                  )}

                  <Separator className="mt-2" />
                </div>
              ))
            )}
          </div>
        </aside>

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
                onValueChange={(v) => {
                  setSort(v as SortOption);
                  setPage(1);
                }}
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
              No products found{hasFilter ? " for the selected filter" : ""}.
            </div>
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
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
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
                      className="px-1 text-sm text-muted-foreground"
                    >
                      …
                    </span>
                  ) : (
                    <Button
                      key={p}
                      size="sm"
                      variant={p === page ? "default" : "outline"}
                      onClick={() => setPage(p as number)}
                    >
                      {p}
                    </Button>
                  ),
                )}
              <Button
                variant="outline"
                size="sm"
                disabled={page === result.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                ›
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
