import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { placeholderProduct } from "@/constants/placeholders";

type ProductCardProduct = {
  id: number;
  name: string;
  displayPrice: number;
  salePrice?: number | null;
  stock: number;
  thumbnail?: { url: string } | null;
};

interface ProductCardProps {
  product: ProductCardProduct;
  href?: string;
  storeName?: string | null;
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
  const onSale = product.salePrice != null && product.salePrice < product.displayPrice;
  const discount = onSale
    ? Math.round((1 - product.salePrice! / product.displayPrice) * 100)
    : 0;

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
        {onSale && product.stock > 0 && (
          <div className="absolute top-2 left-2">
            <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
              -{discount}%
            </span>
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
        <div className="mt-auto pt-2 flex items-baseline gap-1.5">
          {onSale ? (
            <>
              <span className="text-sm font-bold text-red-500">
                {product.salePrice!.toFixed(2)} TND
              </span>
              <span className="text-xs text-muted-foreground line-through">
                {product.displayPrice.toFixed(2)} TND
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-primary">
              {product.displayPrice.toFixed(2)} TND
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
