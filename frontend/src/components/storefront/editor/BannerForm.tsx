import { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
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
import { storeApi } from "@/api/store.api";
import { getApiError } from "@/lib/api-error";
import type {
  BannerConfig,
  BannerHeight,
  BannerOverlay,
  FontFamily,
  TextAlign,
} from "@/lib/customization/types";
import SectionField from "./SectionField";

const HEIGHTS: { value: BannerHeight; label: string }[] = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "tall", label: "Tall" },
];

const OVERLAYS: { value: BannerOverlay; label: string }[] = [
  { value: "none", label: "None" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

const ALIGNS: { value: TextAlign; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const FONTS: { value: FontFamily; label: string }[] = [
  { value: "inter", label: "Inter" },
  { value: "playfair", label: "Playfair Display" },
  { value: "lora", label: "Lora" },
  { value: "space-grotesk", label: "Space Grotesk" },
  { value: "system", label: "System" },
];

export default function BannerForm() {
  const bannerSection = useCustomizationEditor((s) =>
    findSection(s.present, "banner"),
  );
  const storeId = useCustomizationEditor((s) => s.storeId);
  const setSectionConfig = useCustomizationEditor((s) => s.setSectionConfig);
  const toggleSection = useCustomizationEditor((s) => s.toggleSection);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const isPremium = useCustomizationUnlocked();
  const premiumGated = !isPremium;

  if (!bannerSection) return null;

  const banner = { ...bannerSection.config, enabled: bannerSection.enabled };

  const update = (patch: Partial<BannerConfig>) =>
    setSectionConfig(bannerSection.id, { ...bannerSection.config, ...patch });

  const handleFile = async (file: File) => {
    if (!storeId) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please pick an image file.");
      return;
    }
    setUploading(true);
    try {
      const { url } = await storeApi.uploadBanner(storeId, file);
      update({ imageUrl: url });
      toast.success("Banner uploaded");
    } catch (e) {
      toast.error(getApiError(e) ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionField label="Show banner">
        <Switch
          checked={banner.enabled}
          onCheckedChange={() => toggleSection(bannerSection.id)}
        />
      </SectionField>

      <fieldset
        disabled={!banner.enabled}
        className="space-y-4 disabled:opacity-50"
      >
        <SectionField
          label="Banner image"
          hint={
            premiumGated
              ? "Upload locked. Premium accounts can set a custom banner."
              : "Upload an image, or leave empty to fall back to the store thumbnail/logo"
          }
          premium={premiumGated}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = ""; // reset so picking the same file twice fires onChange
            }}
          />

          {banner.imageUrl ? (
            <div className="space-y-2">
              <div className="relative overflow-hidden rounded-md border">
                <img
                  src={banner.imageUrl}
                  alt="Banner preview"
                  className="h-24 w-full object-cover"
                />
                {!premiumGated && (
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="absolute right-1 top-1 h-6 w-6"
                    onClick={() => update({ imageUrl: null })}
                    title="Remove banner image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || premiumGated}
                  className="gap-1"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Uploading…" : "Replace"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || premiumGated}
                className="w-full justify-center gap-1"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading…" : "Upload image"}
              </Button>
              <p className="text-[11px] text-muted-foreground">…or paste a URL:</p>
              <Input
                value={banner.imageUrl ?? ""}
                onChange={(e) =>
                  update({
                    imageUrl: e.target.value === "" ? null : e.target.value,
                  })
                }
                placeholder="https://…"
                className="h-9 text-sm"
                disabled={premiumGated}
              />
            </div>
          )}
        </SectionField>

        <SectionField label="Height">
          <Select
            value={banner.height}
            onValueChange={(v) => update({ height: v as BannerHeight })}
          >
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {HEIGHTS.map((h) => (
                <SelectItem key={h.value} value={h.value}>
                  {h.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>

        <SectionField label="Image overlay" premium={premiumGated}>
          <Select
            value={banner.overlay}
            onValueChange={(v) => update({ overlay: v as BannerOverlay })}
            disabled={premiumGated}
          >
            <SelectTrigger className="h-9">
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

        <SectionField label="Heading text" premium={premiumGated}>
          <Input
            value={banner.heading}
            onChange={(e) => update({ heading: e.target.value })}
            className="h-9 text-sm"
            maxLength={120}
            disabled={premiumGated}
          />
        </SectionField>

        <SectionField label="Heading font" premium={premiumGated}>
          <Select
            value={banner.headingFont}
            onValueChange={(v) => update({ headingFont: v as FontFamily })}
            disabled={premiumGated}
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

        <SectionField label="Heading color" premium={premiumGated}>
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={banner.headingColor}
              onChange={(e) => update({ headingColor: e.target.value })}
              className="h-9 w-12 p-0.5"
              disabled={premiumGated}
            />
            <Input
              value={banner.headingColor}
              onChange={(e) => update({ headingColor: e.target.value })}
              className="h-9 font-mono text-sm"
              disabled={premiumGated}
            />
          </div>
        </SectionField>

        <SectionField label="Heading alignment" premium={premiumGated}>
          <Select
            value={banner.align}
            onValueChange={(v) => update({ align: v as TextAlign })}
            disabled={premiumGated}
          >
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALIGNS.map((a) => (
                <SelectItem key={a.value} value={a.value}>
                  {a.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionField>
      </fieldset>
    </div>
  );
}
