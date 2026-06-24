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
import { useCustomizationUnlocked } from "@/hooks/useCustomizationUnlocked";
import type {
  FontFamily,
  RichTextColumns,
  RichTextConfig,
  RichTextSection,
  TextAlign,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const FONTS: { value: FontFamily; label: string }[] = [
  { value: "inter", label: "Inter" },
  { value: "playfair", label: "Playfair Display" },
  { value: "lora", label: "Lora" },
  { value: "space-grotesk", label: "Space Grotesk" },
  { value: "system", label: "System" },
];

const ALIGNMENTS: { value: TextAlign; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

export default function RichTextForm() {
  const sections = useCustomizationEditor((s) => s.present?.sections);
  const selectedRichTextId = useCustomizationEditor(
    (s) => s.selectedRichTextId,
  );
  const setSectionConfig = useCustomizationEditor((s) => s.setSectionConfig);
  const toggleSection = useCustomizationEditor((s) => s.toggleSection);
  const isPremium = useCustomizationUnlocked();
  const premiumGated = !isPremium;

  // Resolve the active block: the selected id, falling back to the first one.
  const richTextSections = (sections ?? []).filter(
    (s): s is RichTextSection => s.type === "richText",
  );
  const section =
    richTextSections.find((s) => s.id === selectedRichTextId) ??
    richTextSections[0];

  if (!section) return null;

  const config = section.config;
  const update = (patch: Partial<RichTextConfig>) =>
    setSectionConfig(section.id, { ...section.config, ...patch });

  return (
    <div className="space-y-4">
      <SectionField label="Show this block">
        <Switch
          checked={section.enabled}
          onCheckedChange={() => toggleSection(section.id)}
        />
      </SectionField>

      <fieldset
        disabled={!section.enabled}
        className="space-y-4 disabled:opacity-50"
      >
        <SectionField label="Content" hint="Markdown supported.">
          <Textarea
            value={config.contentMd}
            rows={8}
            maxLength={5000}
            className="resize-y font-mono text-xs"
            onChange={(e) => update({ contentMd: e.target.value })}
          />
        </SectionField>

        <SectionField label="Alignment">
          <Select
            value={config.align}
            onValueChange={(v) => update({ align: v as TextAlign })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALIGNMENTS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Font" premium={premiumGated}>
          <Select
            value={config.font}
            disabled={premiumGated}
            onValueChange={(v) => update({ font: v as FontFamily })}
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

        <SectionField label="Text color" premium={premiumGated}>
          <Input
            type="color"
            value={config.textColor}
            disabled={premiumGated}
            className="h-9 w-16 p-1"
            onChange={(e) => update({ textColor: e.target.value })}
          />
        </SectionField>

        <SectionField label="Drop cap" premium={premiumGated}>
          <Switch
            checked={config.dropCap}
            disabled={premiumGated}
            onCheckedChange={(v) => update({ dropCap: v })}
          />
        </SectionField>

        <SectionField label="Columns" premium={premiumGated}>
          <Select
            value={String(config.columns)}
            disabled={premiumGated}
            onValueChange={(v) =>
              update({ columns: Number(v) as RichTextColumns })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Single column</SelectItem>
              <SelectItem value="2">Two columns</SelectItem>
            </SelectContent>
          </Select>
        </SectionField>
      </fieldset>
    </div>
  );
}
