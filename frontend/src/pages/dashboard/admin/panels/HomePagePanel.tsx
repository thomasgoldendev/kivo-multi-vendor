import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useDebouncedCallback } from "use-debounce";
import { GripVerticalIcon, PlusIcon, Trash2Icon, SaveIcon } from "lucide-react";
import { placeholderProduct, placeholderStore } from "@/constants/placeholders";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";
import { homeApi } from "@/api/home.api";
import { productApi } from "@/api/product.api";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { useAuthStore } from "@/stores/auth.store";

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

// ─── Sortable row ──────────────────────────────────────────────────────────

function SortableRow<T extends { id: number }>({
  item,
  onRemove,
  children,
}: {
  item: T;
  onRemove: (id: number) => void;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        aria-label="Drag to reorder"
      >
        <GripVerticalIcon className="h-4 w-4" />
      </button>
      <div className="flex-1 min-w-0">{children}</div>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-7 w-7 text-destructive hover:text-destructive shrink-0"
        onClick={() => onRemove(item.id)}
        title="Remove"
        aria-label="Remove"
      >
        <Trash2Icon className="h-3.5 w-3.5" />
      </Button>
    </li>
  );
}

// ─── Section component ───────────────────────────────────────────────────────

function Section<T extends { id: number }>({
  title,
  subtitle,
  items,
  onAdd,
  onRemove,
  onReorder,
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
  onReorder: (items: T[]) => void;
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

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleSearch = (v: string) => {
    setSearch(v);
    onSearch(v);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = items.findIndex((i) => i.id === active.id);
    const newIdx = items.findIndex((i) => i.id === over.id);
    onReorder(arrayMove(items, oldIdx, newIdx));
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
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={items.map((i) => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="flex flex-col gap-2">
              {items.map((item, idx) => (
                <SortableRow key={item.id} item={item} onRemove={onRemove}>
                  {renderItem(item, idx)}
                </SortableRow>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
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

function HomePagePanelContent() {
  const [products, setProducts] = useState<PickedProduct[]>([]);
  const [stores, setStores] = useState<PickedStore[]>([]);
  const [debouncedProductQuery, setDebouncedProductQuery] = useState("");
  const [debouncedStoreQuery, setDebouncedStoreQuery] = useState("");
  const [productsDirty, setProductsDirty] = useState(false);
  const [storesDirty, setStoresDirty] = useState(false);
  const [savingProducts, setSavingProducts] = useState(false);
  const [savingStores, setSavingStores] = useState(false);

  const hasSeeded = useRef(false);

  const { data: featuredIds } = useQuery({
    queryKey: ["admin", "featured-ids"],
    queryFn: () => homeApi.getFeaturedIds(),
  });

  // Seed local drag state once when IDs first load
  useEffect(() => {
    if (!featuredIds || hasSeeded.current) return;
    hasSeeded.current = true;

    const { productIds, storeIds } = featuredIds;
    if (productIds.length > 0) {
      Promise.all(productIds.map((id) => productApi.getById(id))).then(
        (results) =>
          setProducts(
            results.map((p) => ({
              id: p.id,
              name: p.name,
              displayPrice: p.displayPrice,
              thumbnailUrl: p.thumbnail?.url ?? null,
              storeName: p.store?.name ?? null,
            })),
          ),
      );
    }
    if (storeIds.length > 0) {
      Promise.all(storeIds.map((id) => storeApi.getById(id))).then((results) =>
        setStores(
          results.map((s) => ({
            id: s.id,
            name: s.name,
            logoUrl: s.logoUrl ?? null,
          })),
        ),
      );
    }
  }, [featuredIds]);

  // Debounced product search
  const debounceProductSearch = useDebouncedCallback((q: string) => {
    setDebouncedProductQuery(q.trim());
  }, 300);

  const { data: rawProductHits = [] } = useQuery({
    queryKey: ["admin", "search-products", debouncedProductQuery],
    queryFn: () => productApi.search(debouncedProductQuery, 6),
    enabled: !!debouncedProductQuery,
  });

  const productHits: PickedProduct[] = debouncedProductQuery
    ? rawProductHits.map((p: ProductHit) => ({
        id: p.id,
        name: p.name,
        displayPrice: p.displayPrice,
        thumbnailUrl: p.thumbnail?.url ?? null,
        storeName: p.store?.name ?? null,
      }))
    : [];

  // Debounced store search
  const debounceStoreSearch = useDebouncedCallback((q: string) => {
    setDebouncedStoreQuery(q.trim());
  }, 300);

  const { data: rawStoreHits } = useQuery({
    queryKey: ["admin", "search-stores", debouncedStoreQuery],
    queryFn: () => storeApi.search(1, 6, debouncedStoreQuery),
    enabled: !!debouncedStoreQuery,
  });

  const storeHits: PickedStore[] =
    debouncedStoreQuery && rawStoreHits
      ? rawStoreHits.data.map((s: StoreHit) => ({
          id: s.id,
          name: s.name,
          logoUrl: resolveStoreImg(s.logoUrl),
        }))
      : [];

  // ── Product handlers ──
  const addProduct = (hit: PickedProduct) => {
    if (products.length >= 10) return;
    if (products.some((p) => p.id === hit.id)) return;
    setProducts((prev) => [...prev, hit]);
    setProductsDirty(true);
    debounceProductSearch.cancel();
    setDebouncedProductQuery("");
  };

  const removeProduct = (id: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setProductsDirty(true);
  };

  const reorderProducts = (next: PickedProduct[]) => {
    setProducts(next);
    setProductsDirty(true);
  };

  const saveProducts = async () => {
    setSavingProducts(true);
    try {
      await homeApi.setFeaturedProducts(
        products.map((p, i) => ({ productId: p.id, position: i })),
      );
      setProductsDirty(false);
    } catch (e) {
      toast.error(
        getApiError(e) ?? "Failed to save featured products",
      );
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
    debounceStoreSearch.cancel();
    setDebouncedStoreQuery("");
  };

  const removeStore = (id: number) => {
    setStores((prev) => prev.filter((s) => s.id !== id));
    setStoresDirty(true);
  };

  const reorderStores = (next: PickedStore[]) => {
    setStores(next);
    setStoresDirty(true);
  };

  const saveStores = async () => {
    setSavingStores(true);
    try {
      await homeApi.setFeaturedStores(
        stores.map((s, i) => ({ storeId: s.id, position: i })),
      );
      setStoresDirty(false);
    } catch (e) {
      toast.error(
        getApiError(e) ?? "Failed to save featured stores",
      );
    } finally {
      setSavingStores(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold">Home Page</h2>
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
          onReorder={reorderProducts}
          dirty={productsDirty}
          saving={savingProducts}
          onSave={saveProducts}
          searchPlaceholder="Search products to add…"
          onSearch={debounceProductSearch}
          hits={productHits}
          renderItem={(p) => (
            <div className="flex items-center gap-2">
              <img
                src={p.thumbnailUrl ?? placeholderProduct}
                alt={p.name}
                className="h-8 w-8 rounded object-cover bg-muted shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{p.name}</p>
                {p.storeName && (
                  <p className="text-xs text-muted-foreground truncate">
                    {p.storeName}
                  </p>
                )}
              </div>
              <Badge variant="secondary" className="ml-auto shrink-0 text-xs">
                {p.displayPrice.toFixed(2)} TND
              </Badge>
            </div>
          )}
          renderHit={(p) => (
            <div className="flex items-center gap-2">
              <img
                src={p.thumbnailUrl ?? placeholderProduct}
                alt={p.name}
                className="h-6 w-6 rounded object-cover bg-muted shrink-0"
              />
              <span className="text-sm truncate">{p.name}</span>
              <span className="ml-auto text-xs text-muted-foreground shrink-0">
                {p.displayPrice.toFixed(2)} TND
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
          onReorder={reorderStores}
          dirty={storesDirty}
          saving={savingStores}
          onSave={saveStores}
          searchPlaceholder="Search stores to add…"
          onSearch={debounceStoreSearch}
          hits={storeHits}
          renderItem={(s) => (
            <div className="flex items-center gap-2">
              <img
                src={s.logoUrl ?? placeholderStore}
                alt={s.name}
                className="h-8 w-8 rounded-full object-cover bg-muted shrink-0"
              />
              <p className="text-sm font-medium truncate">{s.name}</p>
            </div>
          )}
          renderHit={(s) => (
            <div className="flex items-center gap-2">
              <img
                src={s.logoUrl ?? placeholderStore}
                alt={s.name}
                className="h-6 w-6 rounded-full object-cover bg-muted shrink-0"
              />
              <span className="text-sm truncate">{s.name}</span>
            </div>
          )}
        />
    </div>
  );
}

export default function HomePagePanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Home Page</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <HomePagePanelContent />;
}
