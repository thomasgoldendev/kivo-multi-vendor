import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, Plus } from "lucide-react";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { useCustomizationUnlocked } from "@/hooks/useCustomizationUnlocked";
import type {
  FooterConfig,
  SocialLink,
  SocialPlatform,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const PLATFORMS: { value: SocialPlatform; label: string }[] = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "tiktok", label: "TikTok" },
  { value: "twitter", label: "Twitter / X" },
  { value: "website", label: "Website" },
];

export default function FooterForm() {
  const footer = useCustomizationEditor((s) => s.present?.footer);
  const setSection = useCustomizationEditor((s) => s.setSection);
  const isPremium = useCustomizationUnlocked();
  const premiumGated = !isPremium;

  if (!footer) return null;

  const update = (patch: Partial<FooterConfig>) =>
    setSection("footer", { ...footer, ...patch });

  const updateLink = (index: number, patch: Partial<SocialLink>) => {
    const next = footer.socialLinks.map((l, i) =>
      i === index ? { ...l, ...patch } : l,
    );
    update({ socialLinks: next });
  };

  const removeLink = (index: number) =>
    update({ socialLinks: footer.socialLinks.filter((_, i) => i !== index) });

  const addLink = () => {
    if (footer.socialLinks.length >= 8) return;
    update({
      socialLinks: [
        ...footer.socialLinks,
        { id: crypto.randomUUID(), platform: "website", url: "https://" },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <SectionField label="Show footer">
        <Switch
          checked={footer.enabled}
          onCheckedChange={(v) => update({ enabled: v })}
        />
      </SectionField>

      <fieldset disabled={!footer.enabled} className="space-y-4 disabled:opacity-50">
        <SectionField label="Transparent background" hint="Let the page background show through">
          <Switch
            checked={footer.background === "transparent"}
            onCheckedChange={(v) =>
              update({ background: v ? "transparent" : "#111111" })
            }
          />
        </SectionField>

        <SectionField label="Background color">
          <div
            className={`flex items-center gap-2 ${
              footer.background === "transparent" ? "opacity-50" : ""
            }`}
          >
            <Input
              type="color"
              value={
                footer.background === "transparent" ? "#111111" : footer.background
              }
              onChange={(e) => update({ background: e.target.value })}
              disabled={footer.background === "transparent"}
              className="h-9 w-12 p-0.5"
            />
            <Input
              value={footer.background}
              onChange={(e) => update({ background: e.target.value })}
              disabled={footer.background === "transparent"}
              className="h-9 font-mono text-sm"
              placeholder="#111111"
            />
          </div>
        </SectionField>

        <SectionField
          label="Footer text"
          hint="Markdown is supported. Sanitised before render."
        >
          <Textarea
            value={footer.contentMd}
            onChange={(e) => update({ contentMd: e.target.value })}
            className="min-h-24 text-sm"
            maxLength={2000}
            placeholder="Free shipping over $50. © Your store."
          />
        </SectionField>

        <SectionField label="Social links" hint="Up to 8" premium={premiumGated}>
          <div className="space-y-2">
            {footer.socialLinks.map((link, i) => (
              <div key={link.id ?? `legacy-${i}`} className="flex items-center gap-2">
                <Select
                  value={link.platform}
                  onValueChange={(v) =>
                    updateLink(i, { platform: v as SocialPlatform })
                  }
                  disabled={premiumGated}
                >
                  <SelectTrigger className="h-9 w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={link.url}
                  onChange={(e) => updateLink(i, { url: e.target.value })}
                  placeholder="https://…"
                  className="h-9 text-sm"
                  disabled={premiumGated}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => removeLink(i)}
                  className="h-9 w-9 shrink-0"
                  disabled={premiumGated}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {footer.socialLinks.length < 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addLink}
                disabled={premiumGated}
                className="gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Add link
              </Button>
            )}
          </div>
        </SectionField>
      </fieldset>
    </div>
  );
}
