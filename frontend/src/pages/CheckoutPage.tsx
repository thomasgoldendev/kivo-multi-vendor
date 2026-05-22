import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import Navbar from "@/components/Navbar";
import { useCartStore } from "@/stores/cart.store";
import { useAuthStore } from "@/stores/auth.store";
import { orderApi } from "@/api/order.api";
import { orderItemApi } from "@/api/order-item.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertCircleIcon,
  ShoppingBagIcon,
  PackageCheckIcon,
} from "lucide-react";
import { placeholderProduct } from "@/constants/placeholders";
import { Alert, AlertDescription } from "@/components/ui/alert";

const checkoutSchema = z.object({
  streetAddress: z
    .string({ error: "Street address is required" })
    .min(3, "Street address is required"),
  city: z.string({ error: "City is required" }).min(1, "City is required"),
  state: z.string({ error: "State is required" }).min(1, "State is required"),
  country: z
    .string({ error: "Country is required" })
    .min(1, "Country is required"),
  zipCode: z
    .string({ error: "ZIP code is required" })
    .min(1, "ZIP code is required"),
  notes: z.string().optional(),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

const TAX_RATE = 0.08;

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, clearCart } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      streetAddress: "",
      city: "",
      state: "",
      country: "Tunisia",
      zipCode: "",
      notes: "",
    },
  });

  // Group items by storeId
  const storeIds = [
    ...new Set(items.map((i) => i.storeId).filter(Boolean)),
  ] as number[];

  const subtotal = items.reduce((s, i) => s + i.displayPrice * i.quantity, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto max-w-3xl px-6 py-24 text-center">
          <ShoppingBagIcon className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h1 className="text-2xl font-bold">Your cart is empty</h1>
          <Button className="mt-8" asChild>
            <Link to="/products">Browse Products</Link>
          </Button>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto max-w-3xl px-6 py-24 text-center">
          <h1 className="text-2xl font-bold">Sign in to checkout</h1>
          <p className="mt-2 text-muted-foreground">
            You need to be logged in to place an order.
          </p>
          <Button className="mt-8" asChild>
            <Link to="/login">Sign In</Link>
          </Button>
        </main>
      </div>
    );
  }

  const onSubmit = async (values: CheckoutForm) => {
    if (storeIds.length === 0) {
      setError("Unable to determine store for cart items.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const orderIds: number[] = [];

      // Create one order per store
      for (const storeId of storeIds) {
        const storeItems = items.filter((item) => item.storeId === storeId);
        const storeSubtotal = storeItems.reduce(
          (s, i) => s + (i.salePrice ?? i.displayPrice) * i.quantity,
          0,
        );
        const storeTax = storeSubtotal * TAX_RATE;
        const storeTotal = storeSubtotal + storeTax;

        const order = await orderApi.create({
          ...values,
          userId: user.id,
          storeId,
          totalAmount: parseFloat(storeTotal.toFixed(2)),
        });

        await Promise.all(
          storeItems.map((item) =>
            orderItemApi.create({
              orderId: order.id,
              productId: item.id,
              quantity: item.quantity,
              unitPrice: item.salePrice ?? item.displayPrice,
              subtotal: parseFloat(
                ((item.salePrice ?? item.displayPrice) * item.quantity).toFixed(2),
              ),
            }),
          ),
        );

        orderIds.push(order.id);
      }

      clearCart();
      navigate(`/order-success?orderIds=${orderIds.join(",")}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "An error occurred. Please try again.";
      setError(
        Array.isArray(msg) ? (msg as string[]).join(", ") : (msg as string),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-2">
          <Link
            to="/cart"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Back to cart
          </Link>
        </div>
        <h1 className="text-3xl font-bold">Checkout</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Fill in your shipping details to complete your order.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          {/* ── Shipping form ── */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <h2 className="text-lg font-semibold">Shipping Address</h2>

              <FormField
                control={form.control}
                name="streetAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Street Address</FormLabel>
                    <FormControl>
                      <Input placeholder="123 Rue de la Liberté" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input placeholder="Tunis" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State / Governorate</FormLabel>
                      <FormControl>
                        <Input placeholder="Tunis" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country</FormLabel>
                      <FormControl>
                        <Input placeholder="Tunisia" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="zipCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ZIP / Postal Code</FormLabel>
                      <FormControl>
                        <Input placeholder="1000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Order Notes (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any special instructions for your order..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {error && (
                <Alert variant="destructive">
                  <AlertCircleIcon className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                <PackageCheckIcon className="mr-2 h-4 w-4" />
                {isLoading ? "Placing Order…" : "Place Order"}
              </Button>
            </form>
          </Form>

          {/* ── Order summary ── */}
          <div className="h-fit rounded-xl border bg-card p-6 space-y-4 sticky top-20">
            <h2 className="text-lg font-bold">Order Summary</h2>
            <Separator />

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => {
                const imgSrc = item.thumbnailUrl ?? placeholderProduct;
                return (
                  <div key={item.id} className="flex gap-3 items-center">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted">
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
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-1">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.storeName} · ×{item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-primary shrink-0">
                      {(item.displayPrice * item.quantity).toFixed(2)} TND
                    </span>
                  </div>
                );
              })}
            </div>

            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{subtotal.toFixed(2)} TND</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax (8%)</span>
                <span>{tax.toFixed(2)} TND</span>
              </div>
            </div>

            <Separator />

            <div className="flex justify-between items-baseline">
              <span className="font-bold">Total</span>
              <span className="text-2xl font-bold">{total.toFixed(2)} TND</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
