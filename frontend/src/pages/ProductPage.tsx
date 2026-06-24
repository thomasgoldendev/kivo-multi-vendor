import { useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { placeholderProduct } from "@/constants/placeholders";
import { useProduct } from "@/hooks/useProduct";
import { useCartStore } from "@/stores/cart.store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import ProductSuggestions from "@/components/ProductSuggestions";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty";
import {
  ShoppingCartIcon,
  HeartIcon,
  StoreIcon,
  CheckCircleIcon,
  PackageXIcon,
  ArrowRightIcon,
  SearchXIcon,
} from "lucide-react";

export default function ProductPage() {
  const { productId } = useParams<{ productId: string }>();
  const [searchParams] = useSearchParams();
  const id = Number(productId);

  const categoryId = searchParams.get("categoryId");
  const subcategoryId = searchParams.get("subcategoryId");
  const backSearch = new URLSearchParams();
  if (categoryId) backSearch.set("categoryId", categoryId);
  if (subcategoryId) backSearch.set("subcategoryId", subcategoryId);
  const backUrl = `/products${backSearch.toString() ? `?${backSearch}` : ""}`;
  const cameFromProducts = Boolean(categoryId);

  const { data: product, isLoading } = useProduct(id);
  const [selectedImg, setSelectedImg] = useState<string | null>(null);
  const addItem = useCartStore((s) => s.addItem);

  if (isLoading) return <LoadingSkeleton />;
  if (!product) return <NotFound />;

  const allImages: string[] = [];
  const thumb = product.thumbnail?.url;
  if (thumb) allImages.push(thumb);
  product.images?.forEach((img) => {
    if (img.url !== thumb) allImages.push(img.url);
  });
  if (allImages.length === 0) allImages.push(placeholderProduct);

  const mainImg = selectedImg ?? allImages[0];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-6xl px-6 py-10">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <span>/</span>
          {cameFromProducts ? (
            <>
              <Link
                to={backUrl}
                className="hover:text-foreground transition-colors"
              >
                Products
              </Link>
              <span>/</span>
            </>
          ) : (
            product.store && (
              <>
                <Link
                  to={`/stores/${product.store.slug}`}
                  className="hover:text-foreground transition-colors"
                >
                  {product.store.name}
                </Link>
                <span>/</span>
              </>
            )
          )}
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* ── Left: Image gallery ── */}
          <div className="flex gap-3">
            {/* Thumbnails strip */}
            {allImages.length > 1 && (
              <div className="flex flex-col gap-2 shrink-0">
                {allImages.map((url, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`View image ${i + 1} of ${allImages.length}`}
                    aria-pressed={mainImg === url}
                    onClick={() => setSelectedImg(url)}
                    className={`h-16 w-16 overflow-hidden rounded-lg border-2 bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      mainImg === url
                        ? "border-primary"
                        : "border-transparent hover:border-muted-foreground/40"
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} — view ${i + 1}`}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = placeholderProduct;
                      }}
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main image */}
            <div className="relative flex-1 overflow-hidden rounded-2xl bg-muted aspect-square">
              <img
                src={mainImg}
                alt={product.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = placeholderProduct;
                }}
              />
              {product.stock === 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <Badge variant="secondary" className="px-4 py-1 text-sm">
                    Out of stock
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {/* ── Right: Product info ── */}
          <div className="flex flex-col gap-5">
            {/* Tags */}
            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((tag) => (
                  <Badge key={tag.id} variant="secondary" className="text-xs">
                    {tag.name}
                  </Badge>
                ))}
              </div>
            )}

            <h1 className="text-3xl font-bold leading-tight">{product.name}</h1>

            {/* Price */}
            {product.salePrice != null &&
            product.salePrice < product.displayPrice ? (
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-red-500">
                  {product.salePrice.toFixed(2)} TND
                </span>
                <span className="text-lg text-muted-foreground line-through">
                  {product.displayPrice.toFixed(2)} TND
                </span>
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                  -
                  {Math.round(
                    (1 - product.salePrice / product.displayPrice) * 100,
                  )}
                  %
                </span>
              </div>
            ) : (
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-primary">
                  {product.displayPrice.toFixed(2)} TND
                </span>
              </div>
            )}

            {/* Stock */}
            <p className="flex items-center gap-1.5 text-sm font-medium">
              {product.status === "UNAVAILABLE" ? (
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <PackageXIcon className="h-4 w-4" aria-hidden="true" />
                  Unavailable
                </span>
              ) : product.stock > 0 ? (
                <span className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                  <CheckCircleIcon className="h-4 w-4" aria-hidden="true" />
                  In stock ({product.stock} available)
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-destructive">
                  <PackageXIcon className="h-4 w-4" aria-hidden="true" />
                  Out of stock
                </span>
              )}
            </p>

            <Separator />

            {/* Description */}
            <p className="text-sm text-muted-foreground leading-relaxed">
              {product.description}
            </p>

            <Separator />

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                type="button"
                size="lg"
                className="flex-1"
                disabled={
                  product.status === "UNAVAILABLE" || product.stock === 0
                }
                onClick={() =>
                  addItem({
                    id: product.id,
                    name: product.name,
                    displayPrice: product.displayPrice,
                    salePrice: product.salePrice ?? null,
                    stock: product.stock,
                    thumbnailUrl: product.thumbnail?.url ?? null,
                    storeId: product.store?.id ?? null,
                    storeName: product.store?.name ?? null,
                    subcategoryName: product.subcategory?.name ?? null,
                  })
                }
              >
                <ShoppingCartIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                Add to cart
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                aria-label="Save to wishlist"
              >
                <HeartIcon className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {/* Store card */}
            {product.store && (
              <Link
                to={`/stores/${product.store.slug}`}
                className="mt-2 flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                  <StoreIcon
                    className="h-5 w-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Sold by</p>
                  <p className="truncate text-sm font-semibold">
                    {product.store.name}
                  </p>
                </div>
                <span className="ml-auto flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                  Visit store
                  <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            )}
          </div>
        </div>

        <ProductSuggestions productId={id} />
      </main>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Skeleton className="mb-6 h-4 w-48" />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <Skeleton className="aspect-square rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
            <Skeleton className="mt-4 h-11 w-full" />
          </div>
        </div>
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto flex max-w-6xl items-center justify-center px-6 py-24">
        <Empty className="border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Product not found</EmptyTitle>
            <EmptyDescription>
              This product may have been removed or the link is incorrect.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link to="/products">Browse products</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </main>
    </div>
  );
}
