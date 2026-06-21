import { useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty";
import {
  SearchIcon,
  GlobeIcon,
  MailIcon,
  ChevronDownIcon,
  StoreIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import StoreCard from "@/components/StoreCard";
import { useStores } from "@/hooks/useStores";

export default function Stores() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useStores(debouncedSearch);

  const stores = data?.pages.flatMap((p) => p.data) ?? [];
  const total = data?.pages[0]?.meta.total ?? 0;

  // Debounce search input → updates debouncedSearch after 400 ms
  const debounce = useDebouncedCallback((value: string) => {
    setDebouncedSearch(value);
  }, 400);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    debounce(value);
  };

  const loadMore = () => fetchNextPage();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* ── Header ── */}
        <section className="border-b bg-muted/30">
          <div className="mx-auto max-w-3xl px-6 py-12 text-center sm:py-16">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Discover our stores
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
              Browse a curated selection of independent sellers and specialized
              boutiques.
            </p>

            {/* Search bar */}
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="mx-auto mt-8 flex max-w-md items-center gap-2"
            >
              <div className="relative flex-1">
                <SearchIcon
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label="Search stores"
                  placeholder="Find a specific store…"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="h-11 bg-card pl-9"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0">
                Search
              </Button>
            </form>
          </div>
        </section>

        {/* ── Store Grid ── */}
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-6">
            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl border bg-card"
                  >
                    <Skeleton className="h-48 rounded-none" />
                    <div className="space-y-3 p-5">
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="mt-4 h-9 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : stores.length === 0 ? (
              <Empty className="border-0 py-20">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <StoreIcon aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>No stores match your search</EmptyTitle>
                  <EmptyDescription>
                    {debouncedSearch
                      ? `We couldn't find any stores for “${debouncedSearch}”. Try a different name.`
                      : "There are no stores to show right now. Check back soon."}
                  </EmptyDescription>
                </EmptyHeader>
                {debouncedSearch && (
                  <EmptyContent>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleSearchChange("")}
                    >
                      Clear search
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {stores.map((store) => (
                  <StoreCard key={store.id} store={store} />
                ))}
              </div>
            )}

            {/* Load More */}
            {hasNextPage && !debouncedSearch && (
              <div className="mt-12 flex flex-col items-center gap-3">
                <Button
                  variant="default"
                  size="lg"
                  onClick={loadMore}
                  disabled={isFetchingNextPage}
                  className="rounded-full px-8"
                >
                  {isFetchingNextPage ? "Loading…" : "Load more stores"}
                  <ChevronDownIcon className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
                <p className="text-sm text-muted-foreground">
                  Showing {stores.length} of {total} stores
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
                <button
                  type="button"
                  aria-label="Visit our website"
                  className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <GlobeIcon className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Email us"
                  className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <MailIcon className="h-4 w-4" aria-hidden="true" />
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
            <span>English · TND</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
