import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { Elements } from "@stripe/react-stripe-js";
import Navbar from "@/components/Navbar";
import PaymentForm from "@/components/checkout/PaymentForm";
import { useCartStore } from "@/stores/cart.store";
import { useAuthStore } from "@/stores/auth.store";
import { paymentApi } from "@/api/payment.api";
import { stripePromise } from "@/lib/stripe";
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
  LockIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { placeholderProduct } from "@/constants/placeholders";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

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

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, clearCart } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Once a PaymentIntent exists we switch from the shipping step to payment.
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [orderIds, setOrderIds] = useState<number[]>([]);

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

  // Mirror the backend total: sale price when the store has an active sale,
  // otherwise displayPrice. The server is authoritative — this is preview only.
  const total = items.reduce(
    (s, i) => s + (i.salePrice ?? i.displayPrice) * i.quantity,
    0,
  );

  if (items.length === 0 && !clientSecret) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <ShoppingBagIcon className="h-7 w-7 text-muted-foreground" />
          </div>
          <h1 className="mt-6 text-2xl font-bold">Your cart is empty</h1>
          <p className="mt-2 text-muted-foreground">
            Add a few products and they'll be waiting here when you're ready to
            check out.
          </p>
          <Button className="mt-8" size="lg" asChild>
            <Link to="/products">Browse products</Link>
          </Button>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <LockIcon className="h-7 w-7 text-muted-foreground" />
          </div>
          <h1 className="mt-6 text-2xl font-bold">Sign in to check out</h1>
          <p className="mt-2 text-muted-foreground">
            You need to be signed in to place an order. Your cart will be kept.
          </p>
          <Button className="mt-8" size="lg" asChild>
            <Link to="/login">Sign in</Link>
          </Button>
        </main>
      </div>
    );
  }

  const onSubmit = async (values: CheckoutForm) => {
    if (!stripePromise) {
      setError("Payments are not configured. Please contact support.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // One call for the whole cart. The backend validates and reserves stock,
      // creates one PENDING order per store, and opens a single PaymentIntent
      // covering the combined total — every price computed server-side.
      const { clientSecret: secret, orderIds: ids } =
        await paymentApi.createCheckout({
          ...values,
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        });

      setOrderIds(ids);
      setClientSecret(secret);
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

  const handlePaid = () => {
    clearCart();
    navigate(`/order-success?orderIds=${orderIds.join(",")}`);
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
          {clientSecret
            ? "Enter your payment details to complete your order."
            : "Fill in your shipping details to continue to payment."}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          {/* ── Left column: shipping form, then payment ── */}
          {!clientSecret ? (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-5"
              >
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    <AlertTitle>We couldn't continue</AlertTitle>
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
                  {isLoading ? "Preparing payment…" : "Continue to Payment"}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
                  Payments are processed securely by Stripe. Cheebo never sees
                  your card details.
                </p>
              </form>
            </Form>
          ) : (
            <Elements
              stripe={stripePromise}
              options={{ clientSecret, appearance: { theme: "stripe" } }}
            >
              <PaymentForm
                amountLabel={`${total.toFixed(2)} TND`}
                returnUrl={`${window.location.origin}/order-success?orderIds=${orderIds.join(",")}`}
                onPaid={handlePaid}
              />
            </Elements>
          )}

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

            <div className="flex justify-between items-baseline">
              <span className="font-bold">Total</span>
              <span className="text-2xl font-bold">{total.toFixed(2)} TND</span>
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
              <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Encrypted, secure checkout. Each store ships your items
                separately.
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
