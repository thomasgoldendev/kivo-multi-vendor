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
import type { HeaderConfig, LogoSize } from "@/lib/customization/types";
import SectionField from "./SectionField";

const LOGO_SIZES: { value: LogoSize; label: string }[] = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
];

export default function HeaderForm() {
  const header = useCustomizationEditor((s) => s.present?.header);
  const setSection = useCustomizationEditor((s) => s.setSection);

  if (!header) return null;

  const update = (patch: Partial<HeaderConfig>) =>
    setSection("header", { ...header, ...patch });

  return (
    <div className="space-y-4">
      <SectionField label="Show logo">
        <Switch
          checked={header.showLogo}
          onCheckedChange={(v) => update({ showLogo: v })}
        />
      </SectionField>

      <SectionField label="Logo size">
        <Select
          value={header.logoSize}
          onValueChange={(v) => update({ logoSize: v as LogoSize })}
          disabled={!header.showLogo}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LOGO_SIZES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionField>

      <SectionField label="Sticky header" hint="Keep the header pinned while scrolling">
        <Switch
          checked={header.sticky}
          onCheckedChange={(v) => update({ sticky: v })}
        />
      </SectionField>

      <SectionField label="Show breadcrumbs">
        <Switch
          checked={header.showBreadcrumbs}
          onCheckedChange={(v) => update({ showBreadcrumbs: v })}
        />
      </SectionField>

      <SectionField label="Transparent background" hint="Let the page background show through">
        <Switch
          checked={header.background === "transparent"}
          onCheckedChange={(v) =>
            update({ background: v ? "transparent" : "#FFFFFF" })
          }
        />
      </SectionField>

      <SectionField label="Background color">
        <div
          className={`flex items-center gap-2 ${
            header.background === "transparent" ? "opacity-50" : ""
          }`}
        >
          <Input
            type="color"
            value={
              header.background === "transparent" ? "#FFFFFF" : header.background
            }
            onChange={(e) => update({ background: e.target.value })}
            disabled={header.background === "transparent"}
            className="h-9 w-12 p-0.5"
          />
          <Input
            value={header.background}
            onChange={(e) => update({ background: e.target.value })}
            disabled={header.background === "transparent"}
            className="h-9 font-mono text-sm"
            placeholder="#FFFFFF"
          />
        </div>
      </SectionField>
    </div>
  );
}
