import { useEffect, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { productApi, type ProductSummary } from "@/api/product.api";
import { categoryApi, type CategoryWithSubs } from "@/api/category.api";
import type { PaginatedResult } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

function sortProducts(products: ProductSummary[], sort: string) {
  const copy = [...products];
  if (sort === "price-asc") return copy.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") return copy.sort((a, b) => b.price - a.price);
  return copy;
}

type Filter = { categoryId: number | null; subcategoryId: number | null };

export default function ProductsPage() {
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState<CategoryWithSubs[]>([]);
  const [result, setResult] = useState<PaginatedResult<ProductSummary> | null>(
    null,
  );
  const [filter, setFilter] = useState<Filter>(() => ({
    categoryId: searchParams.get("categoryId")
      ? Number(searchParams.get("categoryId"))
      : null,
    subcategoryId: searchParams.get("subcategoryId")
      ? Number(searchParams.get("subcategoryId"))
      : null,
  }));
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryApi.getNamesAndSubcategories().then(setCategories);
  }, []);

  useEffect(() => {
    setFilter({
      categoryId: searchParams.get("categoryId")
        ? Number(searchParams.get("categoryId"))
        : null,
      subcategoryId: searchParams.get("subcategoryId")
        ? Number(searchParams.get("subcategoryId"))
        : null,
    });
    setPage(1);
  }, [searchParams]);

  const fetchProducts = useCallback(() => {
    setLoading(true);
    const { categoryId, subcategoryId } = filter;
    let req: Promise<PaginatedResult<ProductSummary>>;
    if (categoryId && subcategoryId) {
      req = productApi.getByCategoryAndSubcategory(
        categoryId,
        subcategoryId,
        page,
        20,
      );
    } else if (categoryId) {
      req = productApi.getByCategory(categoryId, page, 20);
    } else {
      req = productApi.getAll(page, 20);
    }
    req.then(setResult).finally(() => setLoading(false));
  }, [filter, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSubcategoryClick = (categoryId: number, subId: number) => {
    setFilter((prev) => {
      if (prev.subcategoryId === subId) {
        // deselect subcategory → fall back to parent category
        return { categoryId, subcategoryId: null };
      }
      return { categoryId, subcategoryId: subId };
    });
    setPage(1);
  };

  const handleCategoryClick = (categoryId: number) => {
    setFilter((prev) => {
      if (prev.categoryId === categoryId && prev.subcategoryId === null) {
        // deselect category entirely
        return { categoryId: null, subcategoryId: null };
      }
      return { categoryId, subcategoryId: null };
    });
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilter({ categoryId: null, subcategoryId: null });
    setPage(1);
  };

  const sorted = result ? sortProducts(result.data, sort) : [];
  const hasFilter = filter.categoryId !== null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Page header */}
      <div className="border-b bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <h1 className="text-3xl font-bold">All Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse our full catalog of curated products.
          </p>
        </div>
      </div>

      {/* Main: sidebar + grid */}
      <div className="mx-auto max-w-6xl px-6 py-8 flex gap-8">
        {/* Filter Sidebar */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-20 space-y-6">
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
                      checked={filter.categoryId === cat.id}
                      onCheckedChange={() => handleCategoryClick(cat.id)}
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
                      {cat.subcategories.map((sub) => (
                        <li key={sub.id} className="flex items-center gap-2">
                          <Checkbox
                            id={`sub-${sub.id}`}
                            checked={filter.subcategoryId === sub.id}
                            onCheckedChange={() =>
                              handleSubcategoryClick(cat.id, sub.id)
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
        <div className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="mb-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {result
                ? `Showing ${Math.min((page - 1) * 20 + 1, result.meta.total)}–${Math.min(page * 20, result.meta.total)} of ${result.meta.total} products`
                : "Loading…"}
            </p>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Sort by:</span>
              <Select value={sort} onValueChange={setSort}>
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
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-square animate-pulse rounded-xl bg-muted" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : sorted.length === 0 ? (
            <div className="py-24 text-center text-muted-foreground">
              No products found{hasFilter ? " for the selected filter" : ""}.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
              {sorted.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  filter={filter}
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

function ProductCard({
  product,
  filter,
}: {
  product: ProductSummary;
  filter: Filter;
}) {
  const imgSrc = product.thumbnail?.url ?? "/uploads/products/no_img.jpg";
  const params = new URLSearchParams();
  if (filter.categoryId) params.set("categoryId", String(filter.categoryId));
  if (filter.subcategoryId)
    params.set("subcategoryId", String(filter.subcategoryId));
  const search = params.toString();

  return (
    <Link
      to={`/product/${product.id}${search ? `?${search}` : ""}`}
      className="group flex flex-col rounded-xl border bg-card overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={imgSrc}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/uploads/products/no_img.jpg";
          }}
        />
        {product.stock === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Badge variant="secondary">Out of Stock</Badge>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-sm font-medium leading-tight line-clamp-2">
          {product.name}
        </p>
        {product.store && (
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {product.store.name}
          </p>
        )}
        <p className="mt-auto pt-2 text-sm font-semibold text-primary">
          ${product.displayPrice.toFixed(2)}
        </p>
      </div>
    </Link>
  );
}
