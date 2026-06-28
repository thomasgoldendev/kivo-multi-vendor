import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Tag, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/auth.store";
import { useAdminStores } from "@/hooks/useAdminDashboard";
import { storeApi } from "@/api/store.api";
import { getApiError } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { placeholderStore } from "@/constants/placeholders";
import SaleActiveDialog from "@/components/SaleActiveDialog";
import ProductSalesSection from "./ProductSalesSection";

export default function SalePanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "SELLER") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Sale</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This panel is available to sellers only.
        </p>
      </div>
    );
  }
  return <SalePanelContent />;
}

function SalePanelContent() {
  const { data, isLoading } = useAdminStores(1, "");
  const stores = data?.data ?? [];

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [discount, setDiscount] = useState(10);
  const [label, setLabel] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [saleActiveOpen, setSaleActiveOpen] = useState(false);

  const selected = stores.find((s) => s.id === selectedId) ?? null;

  // Load existing sale settings when store selected
  useEffect(() => {
    if (!selectedId) return;
    storeApi.getPageDataBySlug(selected?.slug ?? "").then((d) => {
      setEnabled(d.saleEnabled);
      setDiscount(d.saleDiscountPercent || 10);
      setLabel(d.saleLabel || "");
      setEndsAt(
        d.saleEndsAt ? new Date(d.saleEndsAt).toISOString().slice(0, 16) : "",
      );
    });
  }, [selectedId, selected?.slug]);

  const handleSave = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      await storeApi.updateSale(selectedId, {
        saleEnabled: enabled,
        saleDiscountPercent: discount,
        saleLabel: label,
        saleEndsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
      if (enabled) {
        setSaleActiveOpen(true);
      } else {
        toast.success("Sale disabled.");
      }
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to save sale settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="space-y-6 max-w-xl">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Tag className="h-5 w-5 text-primary" aria-hidden="true" />
          Store Sale
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Apply a percentage discount to all products in a store instantly.
          The sale price is shown on product cards and applied at checkout.
        </p>
      </div>

      {/* Store picker */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading stores…</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {stores.map((store) => (
            <button
              key={store.id}
              type="button"
              onClick={() => setSelectedId(store.id)}
              aria-pressed={selectedId === store.id}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                selectedId === store.id
                  ? "border-primary bg-primary/5"
                  : "hover:bg-muted/40"
              }`}
            >
              <img
                src={store.logoUrl ?? placeholderStore}
                alt={store.name}
                className="h-10 w-10 rounded-lg object-cover border shrink-0"
              />
              <p className="font-medium text-sm truncate">{store.name}</p>
            </button>
          ))}
        </div>
      )}

      {/* Sale config */}
      {selectedId && (
        <div className="rounded-xl border bg-card p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">Enable sale</p>
              <p className="text-xs text-muted-foreground">
                Toggles the discount on all products in this store
              </p>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <fieldset disabled={!enabled} className="space-y-4 disabled:opacity-50">
            <div className="space-y-1.5">
              <Label>Discount percentage</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  max={90}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-24 h-9"
                />
                <span className="text-sm text-muted-foreground">
                  % off all products
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Sale label</Label>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Summer Sale, Flash Deal…"
                maxLength={60}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label>End date & time (optional)</Label>
              <Input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="h-9"
              />
              <p className="text-xs text-muted-foreground">
                Leave empty to run indefinitely until manually disabled.
              </p>
            </div>
          </fieldset>

          {/* Preview */}
          {enabled && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm text-foreground">
              <strong>Preview:</strong> A product priced at{" "}
              <strong>100 TND</strong> will show as{" "}
              <strong>{(100 * (1 - discount / 100)).toFixed(2)} TND</strong>{" "}
              with a <strong>-{discount}%</strong> badge.
            </div>
          )}

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full gap-2"
          >
            {saving ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</>
            ) : (
              "Save Sale Settings"
            )}
          </Button>
        </div>
      )}
      </div>

      {selectedId && <ProductSalesSection storeId={selectedId} />}

      <SaleActiveDialog
        open={saleActiveOpen}
        onOpenChange={setSaleActiveOpen}
        discount={discount}
        label={label}
        storeName={selected?.name ?? null}
        endsAt={endsAt}
      />
    </div>
  );
}
