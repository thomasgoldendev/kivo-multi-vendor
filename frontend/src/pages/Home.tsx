import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { Separator } from "@/components/ui/separator";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  GlobeIcon,
  MailIcon,
  SparklesIcon,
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
        {/* ── Featured Products ── */}
        <section className="py-14">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-bold">Featured Products</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Our weekly editorial selection of the finest items from our
                  global artisan network.
                </p>
              </div>
              <Link
                to="/products"
                className="text-sm font-medium text-primary hover:underline underline-offset-4 flex items-center gap-1"
              >
                View All →
              </Link>
            </div>
          </div>

          {/* Embla carousel */}
          {products.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">
              No featured products yet
            </p>
          ) : (
            <div className="relative">
              {/* Prev */}
              <button
                onClick={scrollPrev}
                className="absolute left-4 top-1/2 z-10 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border bg-background shadow-sm hover:bg-muted transition-colors"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>

              <div className="overflow-hidden" ref={emblaRef}>
                <div className="flex">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="min-w-0 shrink-0 grow-0 basis-[70%] sm:basis-[40%] lg:basis-[30%] px-3 flex items-center justify-center"
                    >
                      <ProductCard
                        product={product}
                        storeName={product.store?.name ?? "Unknown Store"}
                        className="w-full group flex flex-col rounded-xl border bg-card/60 overflow-hidden opacity-70 hover:opacity-90 transition-opacity"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Next */}
              <button
                onClick={scrollNext}
                className="absolute right-4 top-1/2 z-10 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border bg-background shadow-sm hover:bg-muted transition-colors"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>

        {/* ── Recommended For You ── */}
        {recommended && recommended.length > 0 && (
          <section className="py-14 bg-muted/20">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8 flex items-end justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <SparklesIcon className="h-5 w-5 text-primary" />
                    <h2 className="text-2xl font-bold">
                      {hasOrderHistory
                        ? "Recommended For You"
                        : "Best Sellers"}
                    </h2>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {hasOrderHistory
                      ? "Products picked based on your order history."
                      : "The most popular products in our marketplace."}
                  </p>
                </div>
                <Link
                  to="/products"
                  className="text-sm font-medium text-primary hover:underline underline-offset-4 flex items-center gap-1"
                >
                  Browse All →
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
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
        <section className="py-14 bg-muted/30">          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-bold">Explore Stores</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Meet the artisans and brands defining the modern marketplace.
                </p>
              </div>
              <Link
                to="/stores"
                className="text-sm font-medium text-primary hover:underline underline-offset-4 flex items-center gap-1"
              >
                Discover All Vendors →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {stores.length === 0 ? (
                <p className="col-span-full text-center text-muted-foreground py-12">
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
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-xs">
                A curated selection of quality pet products, brought to you by
                trusted sellers and specialized boutiques.
              </p>
              <div className="mt-4 flex gap-3">
                <button className="text-muted-foreground hover:text-foreground transition-colors">
                  <GlobeIcon className="h-4 w-4" />
                </button>
                <button className="text-muted-foreground hover:text-foreground transition-colors">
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
                      className="hover:text-foreground transition-colors"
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
                      className="hover:text-foreground transition-colors"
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
            <span>English · USD</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
