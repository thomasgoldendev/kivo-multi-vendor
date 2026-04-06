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

// ─── Static data ────────────────────────────────────────────────────────────

const NAV_CATEGORIES = [
  "Dog Supplies",
  "Cat Supplies",
  "Bird Supplies",
  "Fish & Aquatics",
  "Small Animals",
];

const FEATURED_PRODUCTS = [
  {
    id: 1,
    name: "Hi-Fi Audio V2",
    store: "Sound Master Labs",
    price: "$349.00",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80",
    featured: false,
  },
  {
    id: 2,
    name: "Organic Chicken & Rice Dog Food",
    store: "Pawsome Pet Foods",
    price: "$49.99",
    image:
      "https://images.unsplash.com/photo-1568640347023-a616a30bc3bd?w=600&q=80",
    featured: true,
    badge: "FEATURED EDITORIAL",
  },
  {
    id: 3,
    name: "Apex Runner X",
    store: "Aero Athletics",
    price: "$180.00",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80",
    featured: false,
  },
  {
    id: 4,
    name: "Feather Wand Cat Toy",
    store: "Happy Tails Toys",
    price: "$9.99",
    image:
      "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400&q=80",
    featured: false,
  },
  {
    id: 5,
    name: "20-Gallon Aquarium Kit",
    store: "Aqua World",
    price: "$119.99",
    image:
      "https://images.unsplash.com/photo-1571752726703-5e7d1f6a986d?w=400&q=80",
    featured: false,
  },
];

const STORES = [
  {
    id: 1,
    name: "Pawsome Pet Foods",
    description:
      "Premium nutrition for your furry companions. Organic, vet-approved meals.",
    itemCount: 5,
    banner:
      "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&q=80",
    avatar: "PP",
  },
  {
    id: 2,
    name: "Whiskers & Wags",
    description:
      "Stylish accessories and cozy essentials for cats and dogs of all breeds.",
    itemCount: 4,
    banner:
      "https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=600&q=80",
    avatar: "WW",
  },
  {
    id: 3,
    name: "Feathered Friends",
    description:
      "Your one-stop shop for bird care. Seeds, cages, toys, and supplements.",
    itemCount: 4,
    banner:
      "https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=600&q=80",
    avatar: "FF",
  },
  {
    id: 4,
    name: "The Grooming Den",
    description: "Professional-grade grooming tools and spa products for pets.",
    itemCount: 5,
    banner:
      "https://images.unsplash.com/photo-1596517038257-a2e4ef14f75a?w=600&q=80",
    avatar: "GD",
  },
];

// ─── Component ───────────────────────────────────────────────────────────────

export default function Home() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    startIndex: 1,
    align: "center",
  });

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-6">
          {/* Logo */}
          <span className="text-base font-bold shrink-0">Cheebo</span>

          {/* Category nav */}
          <nav className="hidden md:flex items-center gap-5 text-sm">
            {NAV_CATEGORIES.map((cat, i) => (
              <a
                key={cat}
                href="#"
                className={
                  i === 0
                    ? "font-semibold text-primary underline underline-offset-4"
                    : "text-muted-foreground hover:text-foreground transition-colors"
                }
              >
                {cat}
              </a>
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
                {FEATURED_PRODUCTS.map((product) => (
                  <div
                    key={product.id}
                    className="min-w-0 shrink-0 grow-0 basis-[70%] sm:basis-[40%] lg:basis-[30%] px-3 flex items-center justify-center"
                  >
                    {product.featured ? (
                      /* Featured (center) card */
                      <div className="w-full rounded-2xl border bg-card shadow-lg overflow-hidden">
                        <div className="aspect-4/3 overflow-hidden">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            {product.badge && (
                              <Badge
                                variant="secondary"
                                className="text-[10px] tracking-wider uppercase"
                              >
                                {product.badge}
                              </Badge>
                            )}
                            <span className="ml-auto text-lg font-bold">
                              {product.price}
                            </span>
                          </div>
                          <h3 className="text-xl font-bold leading-tight">
                            {product.name}
                          </h3>
                          <p className="mt-1 text-sm text-muted-foreground">
                            By {product.store}
                          </p>
                          <Button className="mt-4 w-full">Add to Cart</Button>
                        </div>
                      </div>
                    ) : (
                      /* Side card */
                      <div className="w-full rounded-xl border bg-card/60 overflow-hidden opacity-70 hover:opacity-90 transition-opacity cursor-pointer">
                        <div className="aspect-square overflow-hidden">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="p-3">
                          <p className="text-sm font-medium truncate">
                            {product.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {product.store}
                          </p>
                          <p className="mt-1 text-sm font-semibold">
                            {product.price}
                          </p>
                        </div>
                      </div>
                    )}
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
              <a
                href="#"
                className="text-sm font-medium text-primary hover:underline underline-offset-4 flex items-center gap-1"
              >
                Discover All Vendors →
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {STORES.map((store) => (
                <div
                  key={store.id}
                  className="rounded-xl border bg-card overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* Banner + avatar */}
                  <div className="relative h-32">
                    <img
                      src={store.banner}
                      alt={store.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute -bottom-5 left-4">
                      <Avatar className="h-11 w-11 border-2 border-background shadow">
                        <AvatarFallback className="text-xs font-semibold bg-primary text-primary-foreground">
                          {store.avatar}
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
                      <Badge variant="secondary" className="text-[10px]">
                        {store.itemCount} ITEMS
                      </Badge>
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
