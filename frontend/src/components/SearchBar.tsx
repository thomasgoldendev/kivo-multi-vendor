import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDebouncedCallback } from "use-debounce";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon, PackageIcon, StoreIcon } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { productApi } from "@/api/product.api";
import { placeholderProduct, placeholderStore } from "@/constants/placeholders";
import { storeApi } from "@/api/store.api";

export default function SearchBar() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const navigate = useNavigate();

  const debounceSearch = useDebouncedCallback((q: string) => {
    setDebouncedQuery(q.trim());
  }, 300);

  const { data: productData = [], isFetching: productsFetching } = useQuery({
    queryKey: ["search", "products", debouncedQuery],
    queryFn: () => productApi.search(debouncedQuery, 5),
    enabled: !!debouncedQuery,
  });

  const { data: storeData = [], isFetching: storesFetching } = useQuery({
    queryKey: ["search", "stores", debouncedQuery],
    queryFn: () => storeApi.search(1, 5, debouncedQuery).then((r) => r.data),
    enabled: !!debouncedQuery,
  });

  const products = debouncedQuery ? productData : [];
  const stores = debouncedQuery ? storeData : [];
  const loading = productsFetching || storesFetching;

  // Ctrl+K / Cmd+K to open
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (!value.trim()) {
      debounceSearch.cancel();
      setDebouncedQuery("");
    } else {
      debounceSearch(value);
    }
  };

  const go = (path: string) => {
    setOpen(false);
    setQuery("");
    navigate(path);
  };

  const hasResults = products.length > 0 || stores.length > 0;

  return (
    <>
      {/* Desktop trigger — the search pill */}
      <button
        onClick={() => setOpen(true)}
        className="hidden lg:flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm text-muted-foreground bg-muted/40 w-44 hover:bg-muted/70 transition-colors"
      >
        <SearchIcon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">Search curated goods…</span>
        <kbd className="ml-auto inline-flex h-5 items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] opacity-70">
          ⌘K
        </kbd>
      </button>

      {/* Mobile trigger — compact icon (the pill is too wide for a phone bar) */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Search products and stores"
        className="flex md:hidden h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
      >
        <SearchIcon className="h-5 w-5" />
      </button>

      <CommandDialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) {
            setQuery("");
            debounceSearch.cancel();
            setDebouncedQuery("");
          }
        }}
        title="Search"
        description="Search for products and stores"
      >
        <CommandInput
          placeholder="Search products and stores…"
          value={query}
          onValueChange={handleQueryChange}
        />
        <CommandList>
          {loading && (
            <div className="py-4 text-center text-sm text-muted-foreground animate-pulse">
              Searching…
            </div>
          )}

          {!loading && query.trim() && !hasResults && (
            <CommandEmpty>No results for &ldquo;{query}&rdquo;</CommandEmpty>
          )}

          {!loading && !query.trim() && (
            <CommandEmpty>Start typing to search…</CommandEmpty>
          )}

          {!loading && products.length > 0 && (
            <CommandGroup heading="Products">
              {products.map((product) => (
                <CommandItem
                  key={`product-${product.id}`}
                  value={`product-${product.id}-${product.name}`}
                  onSelect={() => go(`/product/${product.id}`)}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  {product.thumbnail?.url ? (
                    <img
                      src={product.thumbnail.url}
                      alt={product.name}
                      className="h-8 w-8 rounded object-cover shrink-0 bg-muted"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = placeholderProduct;
                      }}
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded bg-muted shrink-0">
                      <PackageIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium">
                      {product.name}
                    </p>
                    {product.store && (
                      <p className="truncate text-xs text-muted-foreground">
                        {product.store.name}
                      </p>
                    )}
                  </div>
                  <div className="ml-auto shrink-0 flex items-center gap-1.5">
                    {product.salePrice != null && product.salePrice < product.displayPrice ? (
                      <>
                        <span className="text-xs font-bold text-red-500">
                          {product.salePrice.toFixed(2)} TND
                        </span>
                        <span className="text-xs text-muted-foreground line-through">
                          {product.displayPrice.toFixed(2)} TND
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-semibold text-primary">
                        {product.displayPrice.toFixed(2)} TND
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {!loading && products.length > 0 && stores.length > 0 && (
            <CommandSeparator />
          )}

          {!loading && stores.length > 0 && (
            <CommandGroup heading="Stores">
              {stores.map((store) => {
                const logoSrc = store.logoUrl
                  ? store.logoUrl.startsWith("http")
                    ? store.logoUrl
                    : `/uploads/stores/${store.logoUrl.replace(/^.*[\\/]/, "")}`
                  : null;
                return (
                  <CommandItem
                    key={`store-${store.id}`}
                    value={`store-${store.id}-${store.name}`}
                    onSelect={() => go(`/stores/${store.slug}`)}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    {logoSrc ? (
                      <img
                        src={logoSrc}
                        alt={store.name}
                        className="h-8 w-8 rounded-full object-cover shrink-0 bg-muted"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = placeholderStore;
                        }}
                      />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted shrink-0">
                        <StoreIcon className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="truncate text-sm font-medium">{store.name}</p>
                      {store.saleEnabled &&
                        (store.saleDiscountPercent ?? 0) > 0 &&
                        (!store.saleEndsAt || new Date(store.saleEndsAt) > new Date()) && (
                          <span className="shrink-0 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            -{store.saleDiscountPercent}%
                          </span>
                        )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
