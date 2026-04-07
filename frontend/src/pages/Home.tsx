import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  ShoppingCartIcon,
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GlobeIcon,
  MailIcon,
} from "lucide-react";
import { productApi, type ProductSummary } from "@/api/product.api";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { categoryApi, type CategoryWithSubs } from "@/api/category.api";

// ─── Component ───────────────────────────────────────────────────────────────

export default function Home() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [categories, setCategories] = useState<CategoryWithSubs[]>([]);
  const [hoveredCat, setHoveredCat] = useState<number | null>(null);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    startIndex: 1,
    align: "center",
  });

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  useEffect(() => {
    productApi
      .getAll(1, 10)
      .then((r) => setProducts(r.data))
      .catch(console.error);
    storeApi
      .getAll(1, 4)
      .then((r) => setStores(r.data))
      .catch(console.error);
    categoryApi
      .getNamesAndSubcategories()
      .then(setCategories)
      .catch(console.error);
  }, []);

  const productImage = (p: ProductSummary) =>
    p.thumbnail?.url ?? p.images?.[0]?.url ?? "/uploads/products/no_img.jpg";

  const storeInitials = (name: string) =>
    name
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-6">
          {/* Logo */}
          <span className="text-base font-bold shrink-0">Cheebo</span>

          {/* Category nav */}
          <nav className="hidden md:flex items-center gap-5 text-sm">
            {categories.map((cat, i) => (
              <div
                key={cat.id}
                className="relative"
                onMouseEnter={() => setHoveredCat(cat.id)}
                onMouseLeave={() => setHoveredCat(null)}
              >
                <a
                  href="#"
                  className={
                    i === 0
                      ? "font-semibold text-primary underline underline-offset-4"
                      : "text-muted-foreground hover:text-foreground transition-colors"
                  }
                >
                  {cat.name}
                </a>

                {/* Subcategory dropdown */}
                {hoveredCat === cat.id && cat.subcategories.length > 0 && (
                  <div className="absolute left-0 top-full pt-2 z-50">
                    <div className="min-w-40 rounded-lg border bg-background shadow-lg py-1">
                      {cat.subcategories.map((sub) => (
                        <a
                          key={sub.id}
                          href="#"
                          className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          {sub.name}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Right side */}
          <div className="ml-auto flex items-center gap-3">
            {/* Search */}
            <div className="hidden sm:flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm text-muted-foreground bg-muted/40 w-44">
              <SearchIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search curated goods…</span>
            </div>

            {/* Cart */}
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingCartIcon className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                3
              </span>
            </Button>

            {/* Avatar */}
            <Avatar className="h-8 w-8 cursor-pointer">
              <AvatarImage src="" />
              <AvatarFallback className="text-xs">U</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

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
              <a
                href="#"
                className="text-sm font-medium text-primary hover:underline underline-offset-4 flex items-center gap-1"
              >
                View All →
              </a>
            </div>
          </div>

          {/* Embla carousel */}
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
                    <div className="w-full rounded-xl border bg-card/60 overflow-hidden opacity-70 hover:opacity-90 transition-opacity cursor-pointer">
                      <div className="aspect-square overflow-hidden">
                        <img
                          src={productImage(product)}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-3">
                        <p className="text-sm font-medium truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {product.store?.name ?? "Unknown Store"}
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                          ${product.displayPrice.toFixed(2)}
                        </p>
                      </div>
                    </div>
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
        </section>

        {/* ── Explore Stores ── */}
        <section className="py-14 bg-muted/30">
          <div className="mx-auto max-w-7xl px-6">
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
              {stores.map((store) => (
                <div
                  key={store.id}
                  className="rounded-xl border bg-card overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* Banner + avatar */}
                  <div className="relative h-32 bg-muted">
                    {store.logoUrl && (
                      <img
                        src={store.logoUrl}
                        alt={store.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute -bottom-5 left-4">
                      <Avatar className="h-11 w-11 border-2 border-background shadow">
                        <AvatarImage src={store.logoUrl ?? undefined} />
                        <AvatarFallback className="text-xs font-semibold bg-primary text-primary-foreground">
                          {storeInitials(store.name)}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="px-4 pt-8 pb-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">
                        {store.name}
                      </span>
                      {store._count !== undefined && (
                        <Badge variant="secondary" className="text-[10px]">
                          {store._count.products} ITEMS
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {store.description}
                    </p>
                    <a
                      href="#"
                      className="mt-3 block text-xs font-medium text-primary hover:underline underline-offset-4"
                    >
                      Visit Boutique
                    </a>
                  </div>
                </div>
              ))}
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
