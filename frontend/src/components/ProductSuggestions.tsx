import ProductCard from "@/components/ProductCard";
import { useProductSuggestions } from "@/hooks/useProductSuggestions";
import type { SuggestionCardData } from "@/api/product.api";

interface ProductSuggestionsProps {
  productId: number;
}

/**
 * Cross-store suggestions for the product page: a cheaper same-item "better
 * deal" and substitute alternatives. Renders nothing until there is at least
 * one suggestion, so the page stays clean when nothing qualifies.
 */
export default function ProductSuggestions({
  productId,
}: ProductSuggestionsProps) {
  const { data } = useProductSuggestions(productId);

  const betterDeal = data?.betterDeal ?? null;
  const alternatives = data?.alternatives ?? [];

  if (!betterDeal && alternatives.length === 0) return null;

  return (
    <section className="mt-12 space-y-8">
      {betterDeal && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Same item, cheaper
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <ProductCard
              product={betterDeal}
              storeName={betterDeal.store?.name ?? null}
            />
          </div>
        </div>
      )}

      {alternatives.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Alternatives</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {alternatives.map((item: SuggestionCardData) => (
              <ProductCard
                key={item.id}
                product={item}
                storeName={item.store?.name ?? null}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
