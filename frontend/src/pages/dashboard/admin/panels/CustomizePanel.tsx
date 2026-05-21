import { useState } from "react";
import { type StoreSummary } from "@/api/store.api";
import type { StoreTemplate } from "@/types";
import { placeholderStore } from "@/constants/placeholders";
import { useAdminStores } from "@/hooks/useAdminDashboard";
import { useAuthStore } from "@/stores/auth.store";
import { Badge } from "@/components/ui/badge";
import StoreCustomizationEditor from "@/components/storefront/editor/StoreCustomizationEditor";

const TEMPLATE_LABELS: Record<StoreTemplate, string> = {
  DEFAULT: "Professional",
  MINIMAL: "Minimal",
  MODERN: "Modern",
  CLASSIC: "Classic",
};

export default function CustomizePanel() {
  const [selectedStore, setSelectedStore] = useState<StoreSummary | null>(null);
  const role = useAuthStore((s) => s.user?.role);
  const { data, isLoading } = useAdminStores(1, "");
  const stores = data?.data ?? [];

  // Hard guard — this feature is seller-only by design. Admins land here
  // only via direct state manipulation; reject them with a clear message.
  if (role !== "SELLER") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Customize</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The customize panel is available to sellers only.
        </p>
      </div>
    );
  }

  if (selectedStore) {
    return (
      <StoreCustomizationEditor
        store={selectedStore}
        onBack={() => setSelectedStore(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Customize</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Select a store to customize its layout, theme and content.
        </p>
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Loading stores…</p>
      )}

      {!isLoading && stores.length === 0 && (
        <p className="text-sm text-muted-foreground">
          You don't have any stores yet.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stores.map((store) => (
          <button
            key={store.id}
            type="button"
            onClick={() => setSelectedStore(store)}
            className="flex items-center gap-4 rounded-xl border bg-card p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img
              src={store.logoUrl ?? placeholderStore}
              alt={store.name}
              className="h-12 w-12 rounded-lg object-cover border shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{store.name}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  {TEMPLATE_LABELS[store.template ?? "CLASSIC"]}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {store.currentStatus}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
