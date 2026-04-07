import { useEffect, useState, useCallback } from "react";
import { useDebouncedCallback } from "use-debounce";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  SearchIcon,
  ShoppingCartIcon,
  GlobeIcon,
  MailIcon,
  MapPinIcon,
  ChevronDownIcon,
} from "lucide-react";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { categoryApi, type CategoryWithSubs } from "@/api/category.api";

const PAGE_SIZE = 6;

export default function Stores() {
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [categories, setCategories] = useState<CategoryWithSubs[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<number | null>(null);

  // Debounce search input → updates debouncedSearch after 400 ms
  const debounce = useDebouncedCallback((value: string) => {
    setDebouncedSearch(value);
    setPage(1);
  }, 400);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    debounce(value);
  };

  // Fetch categories once
  useEffect(() => {
    categoryApi
      .getNamesAndSubcategories()
      .then(setCategories)
      .catch(console.error);
  }, []);

  // Fetch stores whenever debouncedSearch changes (resets list)
  useEffect(() => {
    setLoading(true);
    const fetcher = debouncedSearch
      ? storeApi.search(1, PAGE_SIZE, debouncedSearch)
      : storeApi.getAll(1, PAGE_SIZE);
    fetcher
      .then((res) => {
        setStores(res.data);
        setTotal(res.meta.total);
        setPage(1);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [debouncedSearch]);

  const loadMore = useCallback(() => {
    const nextPage = page + 1;
    setLoading(true);
    const fetcher = debouncedSearch
      ? storeApi.search(nextPage, PAGE_SIZE, debouncedSearch)
      : storeApi.getAll(nextPage, PAGE_SIZE);
    fetcher
      .then((res) => {
        setStores((prev) => [...prev, ...res.data]);
        setPage(nextPage);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, debouncedSearch]);

  const storeInitials = (name: string) =>
    name
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();

  const storeLogoUrl = (store: StoreSummary) =>
    store.logoUrl
      ? store.logoUrl.startsWith("http")
        ? store.logoUrl
        : `/uploads/stores/${store.logoUrl.replace(/^.*[\\/]/, "")}`
      : null;

  const storeThumbnailUrl = (store: StoreSummary) =>
    store.thumbnailUrl
      ? store.thumbnailUrl.startsWith("http")
        ? store.thumbnailUrl
        : `/uploads/stores/${store.thumbnailUrl.replace(/^.*[\\/]/, "")}`
      : null;

  const displayedStores = stores;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-6">
          <Link to="/" className="text-base font-bold shrink-0">
            Cheebo
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-sm">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="relative"
                onMouseEnter={() => setHoveredCat(cat.id)}
                onMouseLeave={() => setHoveredCat(null)}
              >
                <a
                  href="#"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {cat.name}
                </a>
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

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm text-muted-foreground bg-muted/40 w-44">
              <SearchIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search curated goods…</span>
            </div>
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingCartIcon className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                3
              </span>
            </Button>
            <Avatar className="h-8 w-8 cursor-pointer">
              <AvatarImage src="" />
              <AvatarFallback className="text-xs">U</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden py-20 text-white">
          {/* Gradient background */}
          <div className="absolute inset-0 bg-linear-to-br from-indigo-700 via-violet-600 to-purple-700" />
          {/* Subtle pattern overlay */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg,transparent,transparent 40px,rgba(255,255,255,.15) 40px,rgba(255,255,255,.15) 41px),repeating-linear-gradient(90deg,transparent,transparent 40px,rgba(255,255,255,.15) 40px,rgba(255,255,255,.15) 41px)",
            }}
          />

          <div className="relative mx-auto max-w-3xl px-6 text-center">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              Discover Our Boutiques
            </h1>
            <p className="mt-4 text-lg text-white/80 max-w-xl mx-auto">
              Explore a curated selection of independent vendors, artisans, and
              premium brands across the globe.
            </p>

            {/* Search bar */}
            <div className="mt-8 flex items-center gap-2 mx-auto max-w-md">
              <div className="flex flex-1 items-center gap-2 rounded-xl bg-white/10 backdrop-blur border border-white/20 px-4 py-2.5">
                <SearchIcon className="h-4 w-4 text-white/60 shrink-0" />
                <input
                  type="text"
                  placeholder="Find a specific store..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/50 outline-none"
                />
              </div>
              <button className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-violet-700 hover:bg-white/90 transition-colors shrink-0">
                Search
              </button>
            </div>
          </div>
        </section>

        {/* ── Store Grid ── */}
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-6">
            {loading && stores.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border bg-card overflow-hidden animate-pulse"
                  >
                    <div className="h-48 bg-muted" />
                    <div className="p-5 space-y-3">
                      <div className="h-4 bg-muted rounded w-1/2" />
                      <div className="h-3 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-full" />
                      <div className="h-9 bg-muted rounded w-full mt-4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : displayedStores.length === 0 ? (
              <div className="py-24 text-center text-muted-foreground">
                <p className="text-lg font-medium">No stores found</p>
                <p className="mt-1 text-sm">Try adjusting your search query.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedStores.map((store) => {
                  const logo = storeLogoUrl(store);
                  const thumbnail = storeThumbnailUrl(store);
                  return (
                    <div
                      key={store.id}
                      className="rounded-2xl border bg-card overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
                    >
                      {/* Banner — shows thumbnail if set, falls back to logo, then gradient */}
                      <div className="relative h-48 bg-linear-to-br from-muted to-muted/50">
                        {thumbnail || logo ? (
                          <img
                            src={(thumbnail ?? logo)!}
                            alt={store.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src="/uploads/stores/no_img.jpg"
                            alt={store.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                        {/* Avatar overlapping banner */}
                        <div className="absolute -bottom-5 left-5 z-10">
                          <Avatar className="h-14 w-14 border-4 border-card shadow-md">
                            <AvatarImage
                              src={logo ?? "/uploads/stores/no_img.jpg"}
                            />
                            <AvatarFallback>
                              <img
                                src="/uploads/stores/no_img.jpg"
                                alt={store.name}
                                className="h-full w-full object-cover"
                              />
                            </AvatarFallback>
                          </Avatar>
                        </div>
                      </div>

                      {/* Body */}
                      <div className="flex-1 flex flex-col px-5 pt-8 pb-5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-base leading-tight">
                            {store.name}
                          </h3>
                        </div>

                        {/* Location placeholder - shown only if we ever add it */}
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPinIcon className="h-3 w-3 shrink-0" />
                          Independent Boutique
                        </p>

                        <p className="mt-2 text-sm text-muted-foreground line-clamp-2 flex-1">
                          {store.description || "No description available."}
                        </p>

                        <button className="mt-4 w-full rounded-lg border py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                          Visit Store
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Load More */}
            {stores.length < total && !search && (
              <div className="mt-12 flex flex-col items-center gap-3">
                <Button
                  variant="default"
                  size="lg"
                  onClick={loadMore}
                  disabled={loading}
                  className="rounded-full px-8"
                >
                  {loading ? "Loading…" : "Load More Stores"}
                  <ChevronDownIcon className="ml-2 h-4 w-4" />
                </Button>
                <p className="text-sm text-muted-foreground">
                  Showing {stores.length} of {total} boutiques
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t bg-background">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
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
