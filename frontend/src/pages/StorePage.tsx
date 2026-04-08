import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { storeApi, type StoreSummary } from "@/api/store.api";
import {
  productApi,
  type ProductSummary,
  type StoreCategory,
} from "@/api/product.api";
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
  return copy; // newest = default (already ordered by id desc from API)
}

export default function StorePage() {
  const { storeId } = useParams<{ storeId: string }>();
  const id = Number(storeId);

  const [store, setStore] = useState<StoreSummary | null>(null);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [result, setResult] = useState<PaginatedResult<ProductSummary> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const [selectedSubcategory, setSelectedSubcategory] = useState<number | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    storeApi.getById(id).then((s) => setStore(s as unknown as StoreSummary));
    productApi.getStoreCategories(id).then(setCategories);
  }, [id]);

  useEffect(() => {
    setLoading(true);
    productApi
      .getByStore(id, page, 20, selectedSubcategory ?? undefined)
      .then(setResult)
      .finally(() => setLoading(false));
  }, [id, page, selectedSubcategory]);

  const handleSubcategoryClick = (subId: number) => {
    setSelectedSubcategory((prev) => (prev === subId ? null : subId));
    setPage(1);
  };

  const handleClearFilters = () => {
    setSelectedSubcategory(null);
    setPage(1);
  };

  const sorted = result ? sortProducts(result.data, sort) : [];

  const bannerUrl =
    store?.thumbnailUrl ?? store?.logoUrl ?? "/uploads/stores/no_img.jpg";

  const logoUrl = store?.logoUrl ?? "/uploads/stores/no_img.jpg";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Banner */}
      <div className="relative h-72 w-full overflow-hidden bg-muted">
        <img
          src={bannerUrl}
          alt={store?.name ?? "Store banner"}
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/uploads/stores/no_img.jpg";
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
                (e.target as HTMLImageElement).src =
                  "/uploads/stores/no_img.jpg";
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
      <div className="mx-auto max-w-6xl px-6 py-8 flex gap-8">
        {/* Filter Sidebar */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-20 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Filter</h3>
              {selectedSubcategory && (
                <button
                  onClick={handleClearFilters}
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
                    {cat.subcategories.map((sub) => (
                      <li key={sub.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`sub-${sub.id}`}
                          checked={selectedSubcategory === sub.id}
                          onCheckedChange={() => handleSubcategoryClick(sub.id)}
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
              No products found{selectedSubcategory ? " for this filter" : ""}.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
              {sorted.map((product) => (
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

function ProductCard({ product }: { product: ProductSummary }) {
  const imgSrc = product.thumbnail?.url ?? "/uploads/products/no_img.jpg";

  const displayPrice =
    product.displayPrice != null && product.displayPrice !== product.price
      ? product.displayPrice
      : null;

  return (
    <Link
      to={`/product/${product.id}`}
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
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="text-sm font-semibold text-primary">
            ${(product.price / 100).toFixed(2)}
          </span>
          {displayPrice && (
            <span className="text-xs text-muted-foreground line-through">
              ${(displayPrice / 100).toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
