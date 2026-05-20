import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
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

  if (!theme) return null;

  const update = (patch: Partial<ThemeConfig>) =>
    setSection("theme", { ...theme, ...patch });

  return (
    <div className="space-y-4">
      <SectionField label="Primary color" hint="Used for accents, buttons, links">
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
      </SectionField>

      <SectionField label="Corner radius">
        <Select
          value={theme.radius}
          onValueChange={(v) => update({ radius: v as Radius })}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RADII.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionField>

      <SectionField label="Heading font">
        <Select
          value={theme.fontHeading}
          onValueChange={(v) => update({ fontHeading: v as FontFamily })}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONTS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionField>

      <SectionField label="Body font">
        <Select
          value={theme.fontBody}
          onValueChange={(v) => update({ fontBody: v as FontFamily })}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONTS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionField>
    </div>
  );
}
