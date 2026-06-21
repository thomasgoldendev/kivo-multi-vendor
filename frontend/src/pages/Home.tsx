import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  GlobeIcon,
  MailIcon,
  ShieldCheckIcon,
  RotateCcwIcon,
  StoreIcon,
  ArrowRightIcon,
} from "lucide-react";
import { useFeatured } from "@/hooks/useFeatured";
import { useRecommendedProducts } from "@/hooks/useRecommendedProducts";
import { useAuthStore } from "@/stores/auth.store";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import StoreCard from "@/components/StoreCard";

// ─── Component ───────────────────────────────────────────────────────────────

export default function Home() {
  const { data } = useFeatured();
  const { data: recommended } = useRecommendedProducts();
  const hasOrderHistory = useAuthStore((s) => s.user !== null);
  const products = data?.products ?? [];
  const stores = data?.stores ?? [];

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    startIndex: 1,
    align: "center",
  });

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden border-b">
          {/* Warm coral glow — static, no gradient text, no glass. */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute left-1/2 top-[-30%] h-115 w-205 max-w-[140vw] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
          </div>

          <div className="mx-auto max-w-3xl px-6 py-20 text-center sm:py-28">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
              <StoreIcon className="h-3.5 w-3.5 text-primary" />
              Thousands of products from independent sellers
            </span>

            <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              A marketplace built around{" "}
              <span className="text-primary">small sellers</span>.
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
              Browse great products across independent stores — all in one cart,
              one secure checkout. Find something you love, or open a shop of
              your own.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link to="/products">
                  Browse products
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/stores">Explore stores</Link>
              </Button>
            </div>

            {/* Trust strip — inline, not a card grid. */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheckIcon className="h-4 w-4 text-primary" />
                Secure checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RotateCcwIcon className="h-4 w-4 text-primary" />
                Easy returns
              </span>
              <span className="inline-flex items-center gap-1.5">
                <StoreIcon className="h-4 w-4 text-primary" />
                Independent sellers
              </span>
            </div>
          </div>
        </section>

        {/* ── Featured Products ── */}
        <section className="py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Featured products
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  A handpicked selection from across the marketplace, refreshed
                  every week.
                </p>
              </div>
              <Link
                to="/products"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                View all
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Embla carousel */}
          {products.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">
              No featured products yet
            </p>
          ) : (
            <div className="relative">
              {/* Prev */}
              <button
                type="button"
                aria-label="Previous products"
                onClick={scrollPrev}
                className="absolute left-4 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border bg-card shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>

              <div className="overflow-hidden" ref={emblaRef}>
                <div className="flex py-1">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="flex min-w-0 shrink-0 grow-0 basis-[70%] items-center justify-center px-3 sm:basis-[40%] lg:basis-[30%]"
                    >
                      <ProductCard
                        product={product}
                        storeName={product.store?.name ?? "Unknown Store"}
                        className="group flex w-full flex-col overflow-hidden rounded-xl border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:ring-1 hover:ring-primary/20"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Next */}
              <button
                type="button"
                aria-label="Next products"
                onClick={scrollNext}
                className="absolute right-4 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border bg-card shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>

        {/* ── Recommended For You ── */}
        {recommended && recommended.length > 0 && (
          <section className="border-t bg-muted/30 py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    {hasOrderHistory ? "Recommended for you" : "Best sellers"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {hasOrderHistory
                      ? "Picked based on what you've ordered before."
                      : "The products shoppers are loving right now."}
                  </p>
                </div>
                <Link
                  to="/products"
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Browse all
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                {recommended.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    storeName={product.store?.name ?? "Unknown Store"}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Explore Stores ── */}
        <section className="border-t py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Explore stores
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Independent sellers and the shops they've built.
                </p>
              </div>
              <Link
                to="/stores"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Discover all vendors
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {stores.length === 0 ? (
                <p className="col-span-full py-12 text-center text-muted-foreground">
                  No featured stores yet
                </p>
              ) : (
                stores.map((store) => (
                  <StoreCard key={store.id} store={store} variant="compact" />
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t bg-background">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {/* Brand */}
            <div>
              <p className="text-base font-bold">Cheebo</p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                A curated marketplace of products from trusted, independent
                sellers — all in one place.
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  aria-label="Website"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  <GlobeIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Email us"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  <MailIcon className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Marketplace links */}
            <div>
              <p className="text-sm font-semibold">Marketplace</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {["About Us", "Vendor Terms", "Privacy Policy"].map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="transition-colors hover:text-foreground"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support links */}
            <div>
              <p className="text-sm font-semibold">Support</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {["Shipping & Returns", "Contact"].map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="transition-colors hover:text-foreground"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Separator className="my-8" />

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
            <span>© 2026 Cheebo. All rights reserved.</span>
            <span>English · TND</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
