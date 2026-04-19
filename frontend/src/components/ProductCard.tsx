import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { placeholderProduct } from "@/constants/placeholders";

type ProductCardProduct = {
  id: number;
  name: string;
  displayPrice: number;
  stock: number;
  thumbnail?: { url: string } | null;
};

interface ProductCardProps {
  product: ProductCardProduct;
  /** Defaults to /product/:id */
  href?: string;
  /** Optional store name shown below the product name */
  storeName?: string | null;
  /** Replaces the default outer Link className when provided */
  className?: string;
}

export default function ProductCard({
  product,
  href,
  storeName,
  className,
}: ProductCardProps) {
  const imgSrc = product.thumbnail?.url ?? placeholderProduct;
  const to = href ?? `/product/${product.id}`;

  return (
    <Link
      to={to}
      className={
        className ??
        "group flex flex-col rounded-xl border bg-card overflow-hidden hover:shadow-md transition-shadow"
      }
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={imgSrc}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = placeholderProduct;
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
        {storeName && (
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {storeName}
          </p>
        )}
        <p className="mt-auto pt-2 text-sm font-semibold text-primary">
          {product.displayPrice.toFixed(2)} TND
        </p>
      </div>
    </Link>
  );
}
