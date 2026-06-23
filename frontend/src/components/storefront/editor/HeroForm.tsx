import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import type {
  FontFamily,
  HeroAnimation,
  HeroConfig,
  HeroLayout,
  HeroOverlay,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const LAYOUTS: { value: HeroLayout; label: string }[] = [
  { value: "centered", label: "Centered" },
  { value: "split", label: "Split" },
  { value: "full-bleed", label: "Full bleed" },
];

const OVERLAYS: { value: HeroOverlay; label: string }[] = [
  { value: "none", label: "None" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "gradient", label: "Gradient" },
];

const ANIMATIONS: { value: HeroAnimation; label: string }[] = [
  { value: "none", label: "None" },
  { value: "fade", label: "Fade in" },
  { value: "rise", label: "Rise up" },
];

const FONTS: { value: FontFamily; label: string }[] = [
  { value: "inter", label: "Inter" },
  { value: "playfair", label: "Playfair Display" },
  { value: "lora", label: "Lora" },
  { value: "space-grotesk", label: "Space Grotesk" },
  { value: "system", label: "System" },
];

export default function HeroForm() {
  const heroSection = useCustomizationEditor((s) => findSection(s.present, "hero"));
  const setSectionConfig = useCustomizationEditor((s) => s.setSectionConfig);
  const toggleSection = useCustomizationEditor((s) => s.toggleSection);
  const isPremium = useCustomizationUnlocked();
  const premiumGated = !isPremium;

  if (!heroSection) return null;

  const hero = heroSection.config;
  const update = (patch: Partial<HeroConfig>) =>
    setSectionConfig(heroSection.id, { ...heroSection.config, ...patch });

  return (
    <div className="space-y-4">
      <SectionField label="Show hero">
        <Switch
          checked={heroSection.enabled}
          onCheckedChange={() => toggleSection(heroSection.id)}
        />
      </SectionField>

      <fieldset
        disabled={!heroSection.enabled}
        className="space-y-4 disabled:opacity-50"
      >
        <SectionField label="Heading">
          <Input
            value={hero.heading}
            maxLength={120}
            onChange={(e) => update({ heading: e.target.value })}
          />
        </SectionField>

        <SectionField label="Subheading">
          <Textarea
            value={hero.subheading}
            rows={2}
            className="resize-none"
            onChange={(e) => update({ subheading: e.target.value })}
          />
        </SectionField>

        <SectionField
          label="Background image URL"
          hint="Leave empty for a solid background."
        >
          <Input
            value={hero.imageUrl ?? ""}
            placeholder="https://…"
            onChange={(e) => update({ imageUrl: e.target.value || null })}
          />
        </SectionField>

        <div className="grid grid-cols-2 gap-3">
          <SectionField label="Button label">
            <Input
              value={hero.ctaLabel}
              maxLength={60}
              onChange={(e) => update({ ctaLabel: e.target.value })}
            />
          </SectionField>
          <SectionField label="Button link">
            <Input
              value={hero.ctaHref}
              maxLength={300}
              onChange={(e) => update({ ctaHref: e.target.value })}
            />
          </SectionField>
        </div>

        <SectionField label="Layout" premium={premiumGated}>
          <Select
            value={hero.layout}
            disabled={premiumGated}
            onValueChange={(v) => update({ layout: v as HeroLayout })}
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

        <SectionField label="Overlay" premium={premiumGated}>
          <Select
            value={hero.overlay}
            disabled={premiumGated}
            onValueChange={(v) => update({ overlay: v as HeroOverlay })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {OVERLAYS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Heading font" premium={premiumGated}>
          <Select
            value={hero.headingFont}
            disabled={premiumGated}
            onValueChange={(v) => update({ headingFont: v as FontFamily })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONTS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Heading color" premium={premiumGated}>
          <Input
            type="color"
            value={hero.headingColor}
            disabled={premiumGated}
            className="h-9 w-16 p-1"
            onChange={(e) => update({ headingColor: e.target.value })}
          />
        </SectionField>

        <SectionField label="Animation" premium={premiumGated}>
          <Select
            value={hero.animation}
            disabled={premiumGated}
            onValueChange={(v) => update({ animation: v as HeroAnimation })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ANIMATIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>
      </fieldset>
    </div>
  );
}
