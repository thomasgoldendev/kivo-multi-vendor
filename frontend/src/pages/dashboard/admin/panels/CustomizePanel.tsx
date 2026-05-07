import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useQueryClient } from "@tanstack/react-query";
import { storeApi, type StoreSummary } from "@/api/store.api";
import type { StoreTemplate } from "@/types";
import { placeholderStore } from "@/constants/placeholders";
import { STORE_TEMPLATES, PREMIUM_TEMPLATES } from "@/constants/enums";
import { useAdminStores, adminKeys } from "@/hooks/useAdminDashboard";
import { useIsPremium } from "@/hooks/useIsPremium";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, CheckCircle2, ChevronLeft } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const TEMPLATE_LABELS: Record<StoreTemplate, string> = {
  DEFAULT: "Professional",
  MINIMAL: "Minimal",
  MODERN: "Modern",
  CLASSIC: "Classic",
};

const TEMPLATE_DESCRIPTIONS: Record<StoreTemplate, string> = {
  DEFAULT: "Full-width banner · Offset logo · Sidebar · Product grid",
  MINIMAL: "Centered logo · Clean layout · Sidebar · Simple grid",
  MODERN: "Hero banner · Floating logo · Sidebar · Dense grid",
  CLASSIC: "Traditional header · Breadcrumb · Sidebar · Bordered grid",
};

function TemplatePreview({ template }: { template: StoreTemplate }) {
  if (template === "DEFAULT") {
    return (
      <div className="space-y-2 text-xs text-muted-foreground">
        <div className="h-10 w-full bg-primary/20 rounded border border-primary/40 relative">
          <span className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold tracking-wide uppercase">
            Banner
          </span>
        </div>
        <div className="flex items-start gap-2 -mt-3 relative z-10 px-1">
          <div className="h-8 w-8 bg-background rounded-full border-2 border-primary/50 flex items-center justify-center text-[7px] font-semibold shrink-0">
            Logo
          </div>
          <div className="pt-3 flex-1 space-y-1">
            <div className="h-2 bg-foreground/80 rounded w-1/3" />
            <div className="h-1.5 bg-foreground/40 rounded w-2/3" />
          </div>
        </div>
        <div className="flex gap-1.5 pt-1">
          <div className="w-1/5 h-10 bg-secondary rounded border text-[8px] p-1 font-semibold flex items-center justify-center">
            Sidebar
          </div>
          <div className="flex-1 grid grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-10 bg-primary/30 rounded border flex items-center justify-center text-[7px] font-medium"
              >
                Prod.
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (template === "MINIMAL") {
    return (
      <div className="space-y-2 text-xs text-muted-foreground">
        <div className="text-center space-y-1">
          <div className="h-7 w-7 mx-auto bg-primary/40 rounded-full border border-primary flex items-center justify-center text-[7px] font-semibold">
            Logo
          </div>
          <div className="h-2 w-20 mx-auto bg-foreground/80 rounded" />
          <div className="h-1.5 w-28 mx-auto bg-foreground/40 rounded" />
        </div>
        <div className="flex gap-1.5 mt-1">
          <div className="w-1/5 h-10 bg-secondary rounded border text-[8px] p-1 font-semibold flex items-center justify-center">
            Sidebar
          </div>
          <div className="flex-1 grid grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-10 bg-primary/30 rounded border flex items-center justify-center text-[7px] font-medium"
              >
                Prod.
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (template === "MODERN") {
    return (
      <div className="space-y-2 text-xs text-muted-foreground">
        <div className="h-14 bg-linear-to-br from-primary/40 to-primary/20 rounded border border-primary/30 relative p-2 flex items-end gap-1.5">
          <span className="absolute top-1.5 left-0 right-0 text-center text-[7px] font-semibold uppercase tracking-wide">
            Hero Banner
          </span>
          <div className="h-6 w-6 bg-background rounded border-2 border-background flex items-center justify-center text-[6px] font-semibold shrink-0">
            Logo
          </div>
          <div className="flex-1 space-y-0.5">
            <div className="h-1.5 bg-background/90 rounded" />
            <div className="h-1 bg-background/60 rounded" />
          </div>
        </div>
        <div className="flex gap-1.5">
          <div className="w-1/5 h-10 bg-secondary rounded border text-[8px] p-1 font-semibold flex items-center justify-center">
            Sidebar
          </div>
          <div className="flex-1 grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-10 bg-primary/30 rounded border flex items-center justify-center text-[7px] font-medium"
              >
                Prod.
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  // CLASSIC
  return (
    <div className="space-y-2 text-xs text-muted-foreground">
      <div className="flex items-center gap-2 p-1.5 bg-secondary/80 rounded border">
        <div className="h-7 w-7 bg-primary/40 rounded border border-primary flex items-center justify-center text-[7px] font-semibold shrink-0">
          Logo
        </div>
        <div className="flex-1 space-y-1">
          <div className="h-2 bg-foreground/70 rounded" />
          <div className="h-1.5 bg-foreground/40 rounded" />
        </div>
      </div>
      <div className="h-1.5 bg-foreground/30 rounded w-1/2" />
      <div className="flex gap-1.5 pt-1">
        <div className="w-1/4 h-12 bg-secondary rounded border-2 p-1 text-[8px] font-semibold flex items-center justify-center">
          Sidebar
        </div>
        <div className="flex-1 grid grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-12 bg-primary/30 rounded border-2 border-primary/50 flex items-center justify-center text-[7px] font-medium"
            >
              Prod.
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StoreTemplateSelector({
  store,
  onBack,
}: {
  store: StoreSummary;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const { isPremium } = useIsPremium();
  const [selected, setSelected] = useState<StoreTemplate>(
    store.template ?? "CLASSIC",
  );
  const [saving, setSaving] = useState(false);

  const isDirty = selected !== (store.template ?? "CLASSIC");

  const handleSave = async () => {
    setSaving(true);
    try {
      await storeApi.setTemplate(store.id, selected);
      queryClient.invalidateQueries({ queryKey: adminKeys.stores(1, "") });
      toast.success("Template updated successfully");
      onBack();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update template");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="flex items-center gap-3">
          <img
            src={store.logoUrl ?? placeholderStore}
            alt={store.name}
            className="h-9 w-9 rounded object-cover border"
          />
          <div>
            <h2 className="text-lg font-semibold leading-tight">
              {store.name}
            </h2>
            <p className="text-xs text-muted-foreground">Choose a template</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {STORE_TEMPLATES.map((template) => {
          const isPremiumTemplate = PREMIUM_TEMPLATES.includes(template);
          const isLocked = isPremiumTemplate && !isPremium;
          const isSelected = selected === template;

          const card = (
            <button
              key={template}
              type="button"
              disabled={isLocked}
              onClick={() => !isLocked && setSelected(template)}
              className={`relative flex flex-col gap-3 rounded-xl border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-muted-foreground/40"
              } ${isLocked ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
            >
              {isSelected && (
                <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-primary" />
              )}
              {isPremiumTemplate && (
                <span
                  className={`absolute left-3 top-3 flex items-center gap-0.5 text-[10px] font-semibold ${
                    isLocked ? "text-muted-foreground" : "text-amber-500"
                  }`}
                >
                  <Lock className="h-2.5 w-2.5" />
                  Premium
                </span>
              )}
              <div className="mt-4">
                <TemplatePreview template={template} />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  {TEMPLATE_LABELS[template]}
                </p>
                <p className="text-[11px] text-muted-foreground leading-tight">
                  {TEMPLATE_DESCRIPTIONS[template]}
                </p>
              </div>
            </button>
          );

          if (isLocked) {
            return (
              <TooltipProvider key={template}>
                <Tooltip>
                  <TooltipTrigger asChild>{card}</TooltipTrigger>
                  <TooltipContent className="max-w-48 text-xs">
                    Upgrade to premium to unlock this template.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          }
          return card;
        })}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onBack} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={!isDirty || saving}>
          {saving ? "Saving…" : "Save Template"}
        </Button>
      </div>
    </div>
  );
}

export default function CustomizePanel() {
  const [selectedStore, setSelectedStore] = useState<StoreSummary | null>(null);
  const { data, isLoading } = useAdminStores(1, "");
  const stores = data?.data ?? [];

  if (selectedStore) {
    return (
      <StoreTemplateSelector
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
          Select a store to change its layout template.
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
