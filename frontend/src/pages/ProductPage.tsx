import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { productApi } from "@/api/product.api";
import { useCartStore } from "@/stores/cart.store";
import type { Product } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ShoppingCartIcon, HeartIcon, StoreIcon } from "lucide-react";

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

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImg, setSelectedImg] = useState<string | null>(null);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    setLoading(true);
    productApi
      .getById(id)
      .then((p) => {
        setProduct(p);
        // prefer thumbnail, then first image
        const thumb = (p as any).thumbnail?.url ?? p.images?.[0]?.url ?? null;
        setSelectedImg(thumb);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSkeleton />;
  if (!product) return <NotFound />;

  const allImages: string[] = [];
  const thumb = (product as any).thumbnail?.url;
  if (thumb) allImages.push(thumb);
  product.images?.forEach((img) => {
    if (img.url !== thumb) allImages.push(img.url);
  });
  if (allImages.length === 0) allImages.push("/uploads/products/no_img.jpg");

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
                  to={`/stores/${product.store.id}`}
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
                    onClick={() => setSelectedImg(url)}
                    className={`h-16 w-16 overflow-hidden rounded-lg border-2 bg-muted transition-colors ${
                      mainImg === url
                        ? "border-primary"
                        : "border-transparent hover:border-muted-foreground/40"
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} ${i + 1}`}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "/uploads/products/no_img.jpg";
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
                  (e.target as HTMLImageElement).src =
                    "/uploads/products/no_img.jpg";
                }}
              />
              {product.stock === 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <Badge variant="secondary" className="text-sm px-4 py-1">
                    Out of Stock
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
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-primary">
                ${product.displayPrice.toFixed(2)}
              </span>
            </div>

            {/* Stock */}
            <p className="text-sm">
              {product.status === "UNAVAILABLE" ? (
                <span className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Unavailable
                </span>
              ) : product.stock > 0 ? (
                <span className="text-green-600 font-medium">
                  In Stock ({product.stock} available)
                </span>
              ) : (
                <span className="text-destructive font-medium">
                  Out of Stock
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
                    stock: product.stock,
                    thumbnailUrl: (product as any).thumbnail?.url ?? null,
                    storeName: product.store?.name ?? null,
                    subcategoryName:
                      (product as any).subcategory?.name ?? null,
                  })
                }
              >
                <ShoppingCartIcon className="mr-2 h-4 w-4" />
                Add to Cart
              </Button>
              <Button size="lg" variant="outline">
                <HeartIcon className="h-4 w-4" />
              </Button>
            </div>

            {/* Store card */}
            {product.store && (
              <Link
                to={`/stores/${product.store.id}`}
                className="mt-2 flex items-center gap-3 rounded-xl border p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted shrink-0">
                  <StoreIcon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Sold by</p>
                  <p className="text-sm font-semibold">{product.store.name}</p>
                </div>
                <span className="ml-auto text-xs text-primary hover:underline">
                  Visit Store →
                </span>
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-2xl bg-muted" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-6 w-1/4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
            <div className="h-4 w-4/6 animate-pulse rounded bg-muted" />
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
      <main className="flex flex-col items-center justify-center py-32 text-muted-foreground">
        <p className="text-lg font-medium">Product not found.</p>
        <Link to="/" className="mt-4 text-sm text-primary hover:underline">
          Back to Home
        </Link>
      </main>
    </div>
  );
}
