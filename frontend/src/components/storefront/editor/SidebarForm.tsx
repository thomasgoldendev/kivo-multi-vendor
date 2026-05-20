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
import type {
  FilterMode,
  SidebarConfig,
  SidebarWidth,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const WIDTHS: { value: SidebarWidth; label: string }[] = [
  { value: "narrow", label: "Narrow" },
  { value: "medium", label: "Medium" },
  { value: "wide", label: "Wide" },
];

const MODES: { value: FilterMode; label: string }[] = [
  { value: "checkbox", label: "Checkboxes" },
  { value: "radio", label: "Radio buttons" },
  { value: "pills", label: "Pills" },
];

export default function SidebarForm() {
  const sidebar = useCustomizationEditor((s) => s.present?.sidebar);
  const setSection = useCustomizationEditor((s) => s.setSection);

  if (!sidebar) return null;

  const update = (patch: Partial<SidebarConfig>) =>
    setSection("sidebar", { ...sidebar, ...patch });

  return (
    <div className="space-y-4">
      <SectionField label="Show sidebar">
        <Switch
          checked={sidebar.enabled}
          onCheckedChange={(v) => update({ enabled: v })}
        />
      </SectionField>

      <fieldset disabled={!sidebar.enabled} className="space-y-4 disabled:opacity-50">
        <SectionField label="Width">
          <Select
            value={sidebar.width}
            onValueChange={(v) => update({ width: v as SidebarWidth })}
          >
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WIDTHS.map((w) => (
                <SelectItem key={w.value} value={w.value}>
                  {w.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Outer rail color" hint="The strip behind the sidebar">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={sidebar.background}
              onChange={(e) => update({ background: e.target.value })}
              className="h-9 w-12 p-0.5"
            />
            <Input
              value={sidebar.background}
              onChange={(e) => update({ background: e.target.value })}
              className="h-9 font-mono text-sm"
            />
          </div>
        </SectionField>

        <SectionField
          label="Inner panel color"
          hint="The area immediately around the filter controls"
        >
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={sidebar.innerBackground}
              onChange={(e) => update({ innerBackground: e.target.value })}
              className="h-9 w-12 p-0.5"
            />
            <Input
              value={sidebar.innerBackground}
              onChange={(e) => update({ innerBackground: e.target.value })}
              className="h-9 font-mono text-sm"
            />
          </div>
        </SectionField>

        <SectionField label="Text color">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={sidebar.textColor}
              onChange={(e) => update({ textColor: e.target.value })}
              className="h-9 w-12 p-0.5"
            />
            <Input
              value={sidebar.textColor}
              onChange={(e) => update({ textColor: e.target.value })}
              className="h-9 font-mono text-sm"
            />
          </div>
        </SectionField>

        <SectionField label="Filter style">
          <Select
            value={sidebar.filterMode}
            onValueChange={(v) => update({ filterMode: v as FilterMode })}
          >
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODES.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Show category counts">
          <Switch
            checked={sidebar.showCategoryCounts}
            onCheckedChange={(v) => update({ showCategoryCounts: v })}
          />
        </SectionField>

        <SectionField label="Show price range filter">
          <Switch
            checked={sidebar.showPriceRange}
            onCheckedChange={(v) => update({ showPriceRange: v })}
          />
        </SectionField>
      </fieldset>
    </div>
  );
}
