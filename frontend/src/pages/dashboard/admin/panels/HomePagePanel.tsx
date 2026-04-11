import { useEffect, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { GripVerticalIcon, PlusIcon, Trash2Icon, SaveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { homeApi } from "@/api/home.api";
import { productApi } from "@/api/product.api";
import { storeApi, type StoreSummary } from "@/api/store.api";

// ─── Types ────────────────────────────────────────────────────────────────────

type ProductHit = {
  id: number;
  name: string;
  displayPrice: number;
  thumbnail: { url: string } | null;
  store: { id: number; name: string } | null;
};

type StoreHit = Pick<
  StoreSummary,
  "id" | "name" | "logoUrl" | "thumbnailUrl" | "_count"
>;

type PickedProduct = {
  id: number;
  name: string;
  displayPrice: number;
  thumbnailUrl: string | null;
  storeName: string | null;
};
type PickedStore = { id: number; name: string; logoUrl: string | null };

// ─── Helpers ─────────────────────────────────────────────────────────────────

function resolveStoreImg(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return `/uploads/stores/${raw.replace(/^.*[\\/]/, "")}`;
}

// ─── Section component ───────────────────────────────────────────────────────

function Section<T extends { id: number }>({
  title,
  subtitle,
  items,
  onAdd,
  onRemove,
  onMove,
  dirty,
  saving,
  onSave,
  searchPlaceholder,
  renderItem,
  renderHit,
  hits,
  onSearch,
}: {
  title: string;
  subtitle: string;
  items: T[];
  onAdd: (hit: T) => void;
  onRemove: (id: number) => void;
  onMove: (id: number, dir: -1 | 1) => void;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  searchPlaceholder: string;
  renderItem: (item: T, idx: number) => React.ReactNode;
  renderHit: (hit: T) => React.ReactNode;
  hits: T[];
  onSearch: (q: string) => void;
}) {
  const [search, setSearch] = useState("");

  const handleSearch = (v: string) => {
    setSearch(v);
    onSearch(v);
  };

  return (
    <div className="rounded-xl border p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold text-base">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
        <Button size="sm" onClick={onSave} disabled={!dirty || saving}>
          <SaveIcon className="h-3.5 w-3.5 mr-1.5" />
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>

      {/* Current list */}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing selected — showing defaults (latest).
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item, idx) => (
            <li
              key={item.id}
              className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2"
            >
              <GripVerticalIcon className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">{renderItem(item, idx)}</div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  disabled={idx === 0}
                  onClick={() => onMove(item.id, -1)}
                  title="Move up"
                >
                  ↑
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  disabled={idx === items.length - 1}
                  onClick={() => onMove(item.id, 1)}
                  title="Move down"
                >
                  ↓
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  onClick={() => onRemove(item.id)}
                  title="Remove"
                >
                  <Trash2Icon className="h-3.5 w-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Separator />

      {/* Search to add */}
      <div className="flex flex-col gap-2">
        <Input
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="h-8 text-sm"
        />
        {search.trim() && hits.length === 0 && (
          <p className="text-xs text-muted-foreground">No results.</p>
        )}
        {hits.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-lg border bg-popover p-1 shadow-sm">
            {hits.map((hit) => {
              const alreadyAdded = items.some((i) => i.id === hit.id);
              return (
                <li
                  key={hit.id}
                  className="flex items-center justify-between gap-2 rounded px-2 py-1.5 hover:bg-muted transition-colors"
                >
                  <div className="flex-1 min-w-0">{renderHit(hit)}</div>
                  <Button
                    size="sm"
                    variant={alreadyAdded ? "outline" : "default"}
                    className="h-6 text-xs px-2 shrink-0"
                    disabled={alreadyAdded}
                    onClick={() => {
                      onAdd(hit);
                      setSearch("");
                      onSearch("");
                    }}
                  >
                    {alreadyAdded ? (
                      "Added"
                    ) : (
                      <>
                        <PlusIcon className="h-3 w-3 mr-0.5" />
                        Add
                      </>
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

// ─── Main panel ──────────────────────────────────────────────────────────────

export default function HomePagePanel() {
  const [products, setProducts] = useState<PickedProduct[]>([]);
  const [stores, setStores] = useState<PickedStore[]>([]);
  const [productHits, setProductHits] = useState<PickedProduct[]>([]);
  const [storeHits, setStoreHits] = useState<PickedStore[]>([]);
  const [productsDirty, setProductsDirty] = useState(false);
  const [storesDirty, setStoresDirty] = useState(false);
  const [savingProducts, setSavingProducts] = useState(false);
  const [savingStores, setSavingStores] = useState(false);

  // Load current configuration on mount
  useEffect(() => {
    homeApi.getFeaturedIds().then(({ productIds, storeIds }) => {
      if (productIds.length > 0) {
        // fetch full data for each configured product
        Promise.all(productIds.map((id) => productApi.getById(id))).then(
          (results) =>
            setProducts(
              results.map((p) => ({
                id: p.id,
                name: p.name,
                displayPrice: p.displayPrice,
                thumbnailUrl: (p as any).thumbnail?.url ?? null,
                storeName: (p as any).store?.name ?? null,
              })),
            ),
        );
      }
      if (storeIds.length > 0) {
        Promise.all(storeIds.map((id) => storeApi.getById(id))).then(
          (results) =>
            setStores(
              results.map((s) => ({
                id: s.id,
                name: s.name,
                logoUrl: s.logoUrl ?? null,
              })),
            ),
        );
      }
    });
  }, []);

  // Debounced product search
  const searchProducts = useDebouncedCallback(async (q: string) => {
    if (!q.trim()) {
      setProductHits([]);
      return;
    }
    const results = await productApi.search(q.trim(), 6);
    setProductHits(
      results.map((p: ProductHit) => ({
        id: p.id,
        name: p.name,
        displayPrice: p.displayPrice,
        thumbnailUrl: p.thumbnail?.url ?? null,
        storeName: p.store?.name ?? null,
      })),
    );
  }, 300);

  // Debounced store search
  const searchStores = useDebouncedCallback(async (q: string) => {
    if (!q.trim()) {
      setStoreHits([]);
      return;
    }
    const res = await storeApi.search(1, 6, q.trim());
    setStoreHits(
      res.data.map((s: StoreHit) => ({
        id: s.id,
        name: s.name,
        logoUrl: resolveStoreImg(s.logoUrl),
      })),
    );
  }, 300);

  // ── Product handlers ──
  const addProduct = (hit: PickedProduct) => {
    if (products.length >= 10) return;
    if (products.some((p) => p.id === hit.id)) return;
    setProducts((prev) => [...prev, hit]);
    setProductsDirty(true);
    setProductHits([]);
  };

  const removeProduct = (id: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setProductsDirty(true);
  };

  const moveProduct = (id: number, dir: -1 | 1) => {
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
    setProductsDirty(true);
  };

  const saveProducts = async () => {
    setSavingProducts(true);
    try {
      await homeApi.setFeaturedProducts(
        products.map((p, i) => ({ productId: p.id, position: i })),
      );
      setProductsDirty(false);
    } finally {
      setSavingProducts(false);
    }
  };

  // ── Store handlers ──
  const addStore = (hit: PickedStore) => {
    if (stores.length >= 4) return;
    if (stores.some((s) => s.id === hit.id)) return;
    setStores((prev) => [...prev, hit]);
    setStoresDirty(true);
    setStoreHits([]);
  };

  const removeStore = (id: number) => {
    setStores((prev) => prev.filter((s) => s.id !== id));
    setStoresDirty(true);
  };

  const moveStore = (id: number, dir: -1 | 1) => {
    setStores((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
    setStoresDirty(true);
  };

  const saveStores = async () => {
    setSavingStores(true);
    try {
      await homeApi.setFeaturedStores(
        stores.map((s, i) => ({ storeId: s.id, position: i })),
      );
      setStoresDirty(false);
    } finally {
      setSavingStores(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h2 className="text-lg font-bold">Home Page</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Choose which products and stores appear on the public home page. Leave
          empty to show the latest items automatically.
        </p>
      </div>

      {/* Featured Products */}
      <Section<PickedProduct>
        title={`Featured Products (${products.length}/10)`}
        subtitle="Displayed in the carousel on the home page."
        items={products}
        onAdd={addProduct}
        onRemove={removeProduct}
        onMove={moveProduct}
        dirty={productsDirty}
        saving={savingProducts}
        onSave={saveProducts}
        searchPlaceholder="Search products to add…"
        onSearch={searchProducts}
        hits={productHits}
        renderItem={(p) => (
          <div className="flex items-center gap-2">
            {p.thumbnailUrl ? (
              <img
                src={p.thumbnailUrl}
                alt={p.name}
                className="h-8 w-8 rounded object-cover bg-muted shrink-0"
              />
            ) : (
              <div className="h-8 w-8 rounded bg-muted shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{p.name}</p>
              {p.storeName && (
                <p className="text-xs text-muted-foreground truncate">
                  {p.storeName}
                </p>
              )}
            </div>
            <Badge variant="secondary" className="ml-auto shrink-0 text-xs">
              ${p.displayPrice.toFixed(2)}
            </Badge>
          </div>
        )}
        renderHit={(p) => (
          <div className="flex items-center gap-2">
            {p.thumbnailUrl ? (
              <img
                src={p.thumbnailUrl}
                alt={p.name}
                className="h-6 w-6 rounded object-cover bg-muted shrink-0"
              />
            ) : (
              <div className="h-6 w-6 rounded bg-muted shrink-0" />
            )}
            <span className="text-sm truncate">{p.name}</span>
            <span className="ml-auto text-xs text-muted-foreground shrink-0">
              ${p.displayPrice.toFixed(2)}
            </span>
          </div>
        )}
      />

      {/* Featured Stores */}
      <Section<PickedStore>
        title={`Featured Stores (${stores.length}/4)`}
        subtitle="Displayed in the stores grid on the home page."
        items={stores}
        onAdd={addStore}
        onRemove={removeStore}
        onMove={moveStore}
        dirty={storesDirty}
        saving={savingStores}
        onSave={saveStores}
        searchPlaceholder="Search stores to add…"
        onSearch={searchStores}
        hits={storeHits}
        renderItem={(s) => (
          <div className="flex items-center gap-2">
            {s.logoUrl ? (
              <img
                src={s.logoUrl}
                alt={s.name}
                className="h-8 w-8 rounded-full object-cover bg-muted shrink-0"
              />
            ) : (
              <div className="h-8 w-8 rounded-full bg-muted shrink-0" />
            )}
            <p className="text-sm font-medium truncate">{s.name}</p>
          </div>
        )}
        renderHit={(s) => (
          <div className="flex items-center gap-2">
            {s.logoUrl ? (
              <img
                src={s.logoUrl}
                alt={s.name}
                className="h-6 w-6 rounded-full object-cover bg-muted shrink-0"
              />
            ) : (
              <div className="h-6 w-6 rounded-full bg-muted shrink-0" />
            )}
            <span className="text-sm truncate">{s.name}</span>
          </div>
        )}
      />
    </div>
  );
}
