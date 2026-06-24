import { Lock } from "lucide-react";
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
import { FREE_ASPECT_RATIOS } from "@/lib/customization/limits";
import type {
  AspectRatio,
  CardStyle,
  GridColumns,
  ProductGridConfig,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const COLUMNS: { value: GridColumns; label: string }[] = [
  { value: 2, label: "2 columns" },
  { value: 3, label: "3 columns" },
  { value: 4, label: "4 columns" },
];

const STYLES: { value: CardStyle; label: string }[] = [
  { value: "flat", label: "Flat" },
  { value: "shadow", label: "Shadow" },
  { value: "border", label: "Border" },
];

const ASPECTS: { value: AspectRatio; label: string }[] = [
  { value: "1:1", label: "Square (1:1)" },
  { value: "4:5", label: "Portrait (4:5)" },
  { value: "16:9", label: "Landscape (16:9)" },
];

export default function ProductGridForm() {
  const gridSection = useCustomizationEditor((s) =>
    findSection(s.present, "productGrid"),
  );
  const setSectionConfig = useCustomizationEditor((s) => s.setSectionConfig);
  const isPremium = useCustomizationUnlocked();
  const premiumGated = !isPremium;

  if (!gridSection) return null;

  const grid = gridSection.config;

  const update = (patch: Partial<ProductGridConfig>) =>
    setSectionConfig(gridSection.id, { ...gridSection.config, ...patch });

  return (
    <div className="space-y-4">
      <SectionField
        label="Transparent background"
        hint="Let the page background show through behind the cards"
      >
        <Switch
          checked={grid.background === "transparent"}
          onCheckedChange={(v) =>
            update({ background: v ? "transparent" : "#FFFFFF" })
          }
          disabled={premiumGated}
        />
      </SectionField>

      <SectionField label="Background color" premium={premiumGated}>
        <div
          className={`flex items-center gap-2 ${
            grid.background === "transparent" ? "opacity-50" : ""
          }`}
        >
          <Input
            type="color"
            value={
              grid.background === "transparent" ? "#FFFFFF" : grid.background
            }
            onChange={(e) => update({ background: e.target.value })}
            disabled={premiumGated || grid.background === "transparent"}
            className="h-9 w-12 p-0.5"
          />
          <Input
            value={grid.background}
            onChange={(e) => update({ background: e.target.value })}
            disabled={premiumGated || grid.background === "transparent"}
            className="h-9 font-mono text-sm"
            placeholder="#FFFFFF"
          />
        </div>
      </SectionField>

      <SectionField label="Columns">
        <Select
          value={String(grid.columns)}
          onValueChange={(v) =>
            update({ columns: Number(v) as GridColumns })
          }
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COLUMNS.map((c) => (
              <SelectItem key={c.value} value={String(c.value)}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionField>

      <SectionField label="Card style">
        <Select
          value={grid.cardStyle}
          onValueChange={(v) => update({ cardStyle: v as CardStyle })}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STYLES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionField>

      <SectionField
        label="Image aspect ratio"
        hint={
          premiumGated ? "Portrait and landscape unlock with premium" : undefined
        }
      >
        <Select
          value={grid.aspectRatio}
          onValueChange={(v) => update({ aspectRatio: v as AspectRatio })}
          disabled={premiumGated}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ASPECTS.map((a) => {
              const locked = premiumGated && !FREE_ASPECT_RATIOS.includes(a.value);
              return (
                <SelectItem
                  key={a.value}
                  value={a.value}
                  disabled={locked}
                  className={locked ? "opacity-50" : ""}
                >
                  {a.label}
                  {locked && (
                    <Lock className="ml-1 inline-block h-2.5 w-2.5 align-middle" />
                  )}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </SectionField>
    </div>
  );
}
