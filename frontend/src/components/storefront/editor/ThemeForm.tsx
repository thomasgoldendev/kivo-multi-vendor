import { Lock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { useCustomizationUnlocked } from "@/hooks/useCustomizationUnlocked";
import {
  FREE_FONTS,
  FREE_PALETTE,
  FREE_RADII,
} from "@/lib/customization/limits";
import type {
  FontFamily,
  Radius,
  ThemeConfig,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const FONTS: { value: FontFamily; label: string }[] = [
  { value: "inter", label: "Inter" },
  { value: "playfair", label: "Playfair Display" },
  { value: "lora", label: "Lora" },
  { value: "space-grotesk", label: "Space Grotesk" },
  { value: "system", label: "System default" },
];

const RADII: { value: Radius; label: string }[] = [
  { value: "sharp", label: "Sharp (0px)" },
  { value: "soft", label: "Soft (10px)" },
  { value: "round", label: "Pill (fully rounded)" },
];

export default function ThemeForm() {
  const theme = useCustomizationEditor((s) => s.present?.theme);
  const setSection = useCustomizationEditor((s) => s.setSection);
  const isPremium = useCustomizationUnlocked();

  if (!theme) return null;

  const update = (patch: Partial<ThemeConfig>) =>
    setSection("theme", { ...theme, ...patch });

  return (
    <div className="space-y-4">
      <SectionField
        label="Primary color"
        hint={
          isPremium
            ? "Used for accents, buttons, links"
            : "Choose from the curated palette. Upgrade for free-form hex."
        }
      >
        {isPremium ? (
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={theme.primaryColor}
              onChange={(e) => update({ primaryColor: e.target.value })}
              className="h-9 w-12 p-0.5"
            />
            <Input
              value={theme.primaryColor}
              onChange={(e) => update({ primaryColor: e.target.value })}
              className="h-9 font-mono text-sm"
              placeholder="#1E40AF"
            />
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {FREE_PALETTE.map((hex) => (
              <button
                type="button"
                key={hex}
                onClick={() => update({ primaryColor: hex })}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  theme.primaryColor === hex
                    ? "border-foreground scale-110"
                    : "border-muted hover:border-muted-foreground"
                }`}
                style={{ background: hex }}
                title={hex}
              />
            ))}
            {!FREE_PALETTE.includes(theme.primaryColor) && (
              <div
                className="h-7 w-7 rounded-full border-2 border-amber-400 opacity-70"
                style={{ background: theme.primaryColor }}
                title={`${theme.primaryColor} (current — premium)`}
              />
            )}
          </div>
        )}
      </SectionField>

      <SectionField
        label="Corner radius"
        hint={isPremium ? undefined : "Other radii unlock with premium"}
      >
        <Select
          value={theme.radius}
          onValueChange={(v) => update({ radius: v as Radius })}
          disabled={!isPremium}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RADII.map((r) => {
              const locked = !isPremium && !FREE_RADII.includes(r.value);
              return (
                <SelectItem
                  key={r.value}
                  value={r.value}
                  disabled={locked}
                  className={locked ? "opacity-50" : ""}
                >
                  {r.label}
                  {locked && (
                    <Lock className="ml-1 inline-block h-2.5 w-2.5 align-middle" />
                  )}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </SectionField>

      <SectionField
        label="Heading font"
        hint={isPremium ? undefined : "Other fonts unlock with premium"}
      >
        <Select
          value={theme.fontHeading}
          onValueChange={(v) => update({ fontHeading: v as FontFamily })}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONTS.map((f) => {
              const locked = !isPremium && !FREE_FONTS.includes(f.value);
              return (
                <SelectItem
                  key={f.value}
                  value={f.value}
                  disabled={locked}
                  className={locked ? "opacity-50" : ""}
                >
                  {f.label}
                  {locked && (
                    <Lock className="ml-1 inline-block h-2.5 w-2.5 align-middle" />
                  )}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </SectionField>

      <SectionField
        label="Body font"
        hint={isPremium ? undefined : "Other fonts unlock with premium"}
      >
        <Select
          value={theme.fontBody}
          onValueChange={(v) => update({ fontBody: v as FontFamily })}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONTS.map((f) => {
              const locked = !isPremium && !FREE_FONTS.includes(f.value);
              return (
                <SelectItem
                  key={f.value}
                  value={f.value}
                  disabled={locked}
                  className={locked ? "opacity-50" : ""}
                >
                  {f.label}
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
