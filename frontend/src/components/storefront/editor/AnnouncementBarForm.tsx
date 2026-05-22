import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import type { AnnouncementBarConfig } from "@/lib/customization/types";
import SectionField from "./SectionField";

export default function AnnouncementBarForm() {
  const bar = useCustomizationEditor((s) => s.present?.announcementBar);
  const setSection = useCustomizationEditor((s) => s.setSection);

  if (!bar) return null;

  const update = (patch: Partial<AnnouncementBarConfig>) =>
    setSection("announcementBar", { ...bar, ...patch });

  return (
    <div className="space-y-4">
      <SectionField label="Show bar">
        <Switch
          checked={bar.enabled}
          onCheckedChange={(v) => update({ enabled: v })}
        />
      </SectionField>

      <fieldset disabled={!bar.enabled} className="space-y-4 disabled:opacity-50">
        <SectionField label="Message text" hint="Max 160 characters">
          <Input
            value={bar.text}
            onChange={(e) => update({ text: e.target.value })}
            placeholder="Free shipping on orders over $50 🎉"
            maxLength={160}
            className="h-9 text-sm"
          />
        </SectionField>

        <SectionField label="Link URL" hint="Optional — makes the bar clickable">
          <Input
            value={bar.link ?? ""}
            onChange={(e) =>
              update({ link: e.target.value === "" ? null : e.target.value })
            }
            placeholder="https://…"
            className="h-9 text-sm"
          />
        </SectionField>

        <SectionField label="Background color">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={bar.background}
              onChange={(e) => update({ background: e.target.value })}
              className="h-9 w-12 p-0.5"
            />
            <Input
              value={bar.background}
              onChange={(e) => update({ background: e.target.value })}
              className="h-9 font-mono text-sm"
              placeholder="#1E40AF"
            />
          </div>
        </SectionField>

        <SectionField label="Text color">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={bar.textColor}
              onChange={(e) => update({ textColor: e.target.value })}
              className="h-9 w-12 p-0.5"
            />
            <Input
              value={bar.textColor}
              onChange={(e) => update({ textColor: e.target.value })}
              className="h-9 font-mono text-sm"
              placeholder="#FFFFFF"
            />
          </div>
        </SectionField>
      </fieldset>
    </div>
  );
}
