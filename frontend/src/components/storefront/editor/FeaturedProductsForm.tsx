import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { findSection } from "@/lib/customization/sections";
import { useCustomizationUnlocked } from "@/hooks/useCustomizationUnlocked";
import { useCraftEditorCtx } from "../craft/CraftEditorContext";
import type {
  FeaturedCardStyle,
  FeaturedLayout,
  FeaturedProductsConfig,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const MAX_PICKS = 12;

const LAYOUTS: { value: FeaturedLayout; label: string }[] = [
  { value: "grid", label: "Grid" },
  { value: "spotlight", label: "Spotlight" },
  { value: "carousel", label: "Carousel" },
];

const CARD_STYLES: { value: FeaturedCardStyle; label: string }[] = [
  { value: "basic", label: "Basic" },
  { value: "elevated", label: "Elevated" },
  { value: "outline", label: "Outline" },
];

export default function FeaturedProductsForm() {
  const section = useCustomizationEditor((s) =>
    findSection(s.present, "featuredProducts"),
  );
  const setSectionConfig = useCustomizationEditor((s) => s.setSectionConfig);
  const toggleSection = useCustomizationEditor((s) => s.toggleSection);
  const isPremium = useCustomizationUnlocked();
  const premiumGated = !isPremium;
  const { products } = useCraftEditorCtx();

  if (!section) return null;

  const config = section.config;
  const update = (patch: Partial<FeaturedProductsConfig>) =>
    setSectionConfig(section.id, { ...section.config, ...patch });

  const togglePick = (id: number) => {
    const picked = config.productIds.includes(id);
    if (picked) {
      update({ productIds: config.productIds.filter((x) => x !== id) });
    } else if (config.productIds.length < MAX_PICKS) {
      update({ productIds: [...config.productIds, id] });
    }
  };

  return (
    <div className="space-y-4">
      <SectionField label="Show featured products">
        <Switch
          checked={section.enabled}
          onCheckedChange={() => toggleSection(section.id)}
        />
      </SectionField>

      <fieldset
        disabled={!section.enabled}
        className="space-y-4 disabled:opacity-50"
      >
        <SectionField label="Heading">
          <Input
            value={config.heading}
            maxLength={80}
            onChange={(e) => update({ heading: e.target.value })}
          />
        </SectionField>

        <SectionField
          label="Products"
          hint={`Pick up to ${MAX_PICKS}. ${config.productIds.length} selected.`}
        >
          <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-1">
            {products.length === 0 ? (
              <p className="px-2 py-3 text-xs text-muted-foreground">
                No products available to feature yet.
              </p>
            ) : (
              products.map((p) => {
                const picked = config.productIds.includes(p.id);
                const atCap =
                  !picked && config.productIds.length >= MAX_PICKS;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePick(p.id)}
                    disabled={atCap}
                    className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors ${
                      picked
                        ? "bg-primary/10 text-foreground"
                        : "hover:bg-muted disabled:opacity-40"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        picked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input"
                      }`}
                    >
                      {picked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate">{p.name}</span>
                  </button>
                );
              })
            )}
          </div>
        </SectionField>

        <SectionField label="Layout" premium={premiumGated}>
          <Select
            value={config.layout}
            disabled={premiumGated}
            onValueChange={(v) => update({ layout: v as FeaturedLayout })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LAYOUTS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Card style" premium={premiumGated}>
          <Select
            value={config.cardStyle}
            disabled={premiumGated}
            onValueChange={(v) => update({ cardStyle: v as FeaturedCardStyle })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARD_STYLES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Accent badge" premium={premiumGated}>
          <Switch
            checked={config.accentBadge}
            disabled={premiumGated}
            onCheckedChange={(v) => update({ accentBadge: v })}
          />
        </SectionField>

        {config.accentBadge && (
          <SectionField label="Badge label">
            <Input
              value={config.badgeLabel}
              maxLength={40}
              onChange={(e) => update({ badgeLabel: e.target.value })}
            />
          </SectionField>
        )}
      </fieldset>
    </div>
  );
}
