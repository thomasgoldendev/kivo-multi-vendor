import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { placeholderProduct } from "@/constants/placeholders";
import { useCartStore } from "@/stores/cart.store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Trash2Icon, ShoppingBagIcon, TruckIcon } from "lucide-react";

const TAX_RATE = 0.08;

export default function CartPage() {
  const { items, removeItem, updateQuantity } = useCartStore();
  const navigate = useNavigate();
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);

  const subtotal = items.reduce(
    (sum, item) => sum + item.displayPrice * item.quantity,
    0,
  );
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const qualifiesFreeShipping = subtotal >= 500;

  const handleApplyPromo = () => {
    if (promoCode.trim()) setPromoApplied(true);
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto max-w-3xl px-6 py-24 text-center">
          <ShoppingBagIcon className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h1 className="text-2xl font-bold">Your cart is empty</h1>
          <p className="mt-2 text-muted-foreground">
            Add some products and they'll show up here.
          </p>
          <Button className="mt-8" asChild>
            <Link to="/products">Browse Products</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-3xl font-bold">Your Curated Collection</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review your selections before we prepare them for your companions.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          {/* ── Cart items ── */}
          <div className="space-y-4">
            {items.map((item) => {
              const imgSrc = item.thumbnailUrl ?? placeholderProduct;
              return (
                <div
                  key={item.id}
                  className="flex gap-4 rounded-xl border bg-card p-4"
                >
                  {/* Thumbnail */}
                  <Link to={`/product/${item.id}`} className="shrink-0">
                    <div className="h-20 w-20 overflow-hidden rounded-lg bg-muted">
                      <img
                        src={imgSrc}
                        alt={item.name}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            placeholderProduct;
                        }}
                      />
                    </div>
                  </Link>

                  {/* Info */}
                  <div className="flex flex-1 flex-col gap-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {item.subcategoryName && (
                          <Badge
                            variant="secondary"
                            className="mb-1 text-[10px] uppercase tracking-wider"
                          >
                            {item.subcategoryName}
                          </Badge>
                        )}
                        <Link
                          to={`/product/${item.id}`}
                          className="block text-sm font-semibold leading-snug hover:underline line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        {item.storeName && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {item.storeName}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="shrink-0 text-muted-foreground hover:text-destructive transition-colors"
                        aria-label="Remove item"
                      >
                        <Trash2Icon className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Qty + price row */}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      {/* Quantity stepper */}
                      <div className="flex items-center rounded-lg border">
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          className="flex h-8 w-8 items-center justify-center text-sm hover:bg-muted transition-colors rounded-l-lg"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          className="flex h-8 w-8 items-center justify-center text-sm hover:bg-muted transition-colors rounded-r-lg disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-base font-semibold text-primary">
                        {(item.displayPrice * item.quantity).toFixed(2)} TND
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Order Summary ── */}
          <div className="h-fit rounded-xl border bg-card p-6 space-y-4 sticky top-20">
            <h2 className="text-lg font-bold">Order Summary</h2>
            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{subtotal.toFixed(2)} TND</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                {qualifiesFreeShipping ? (
                  <span className="text-green-600 dark:text-green-400 font-medium">Free</span>
                ) : (
                  <span className="text-primary">Calculated at next step</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Estimated Tax</span>
                <span className="font-medium">{tax.toFixed(2)} TND</span>
              </div>
            </div>

            <Separator />

            <div className="flex justify-between items-baseline">
              <span className="text-base font-bold">Total</span>
              <span className="text-2xl font-bold">{total.toFixed(2)} TND</span>
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={() => navigate("/checkout")}
            >
              Proceed to Checkout
            </Button>

            {subtotal < 500 && (
              <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                <TruckIcon className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  Add{" "}
                  <span className="font-semibold text-foreground">
                    {(350 - subtotal).toFixed(2)} TND
                  </span>{" "}
                  more for complimentary delivery.
                </span>
              </div>
            )}

            {/* Promo code */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Promo Code
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter code…"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="text-sm"
                  disabled={promoApplied}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleApplyPromo}
                  disabled={!promoCode.trim() || promoApplied}
                >
                  {promoApplied ? "Applied" : "Apply"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
