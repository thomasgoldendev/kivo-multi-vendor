import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useStoreCustomization, useStorePageDataBySlug } from "@/hooks/useStorePage";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { PRESETS, type PresetName } from "@/lib/customization/presets";
import { hydrateCustomization } from "@/lib/customization/hydrate";
import { FREE_PRESETS } from "@/lib/customization/limits";
import { useCustomizationUnlocked } from "@/hooks/useCustomizationUnlocked";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, Undo2, Redo2, RotateCcw } from "lucide-react";
import { getApiError } from "@/lib/api-error";
import ThemeForm from "./ThemeForm";
import HeaderForm from "./HeaderForm";
import BannerForm from "./BannerForm";
import SidebarForm from "./SidebarForm";
import ProductGridForm from "./ProductGridForm";
import FooterForm from "./FooterForm";
import EditorPreview from "./EditorPreview";

type SectionKey =
  | "theme"
  | "header"
  | "banner"
  | "sidebar"
  | "productGrid"
  | "footer";

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "theme", label: "Theme" },
  { key: "header", label: "Header" },
  { key: "banner", label: "Banner" },
  { key: "sidebar", label: "Sidebar" },
  { key: "productGrid", label: "Product grid" },
  { key: "footer", label: "Footer" },
];

const FORMS: Record<SectionKey, React.ComponentType> = {
  theme: ThemeForm,
  header: HeaderForm,
  banner: BannerForm,
  sidebar: SidebarForm,
  productGrid: ProductGridForm,
  footer: FooterForm,
};

interface Props {
  store: StoreSummary;
  onBack: () => void;
}

export default function StoreCustomizationEditor({ store, onBack }: Props) {
  const queryClient = useQueryClient();
  const { data: customization, isLoading: loadingC } = useStoreCustomization(
    store.slug,
  );
  const { data: pageData } = useStorePageDataBySlug(store.slug);

  const init = useCustomizationEditor((s) => s.init);
  const present = useCustomizationEditor((s) => s.present);
  const isDirty = useCustomizationEditor((s) => s.isDirty());
  const canUndo = useCustomizationEditor((s) => s.canUndo());
  const canRedo = useCustomizationEditor((s) => s.canRedo());
  const undo = useCustomizationEditor((s) => s.undo);
  const redo = useCustomizationEditor((s) => s.redo);
  const reset = useCustomizationEditor((s) => s.reset);
  const applyPreset = useCustomizationEditor((s) => s.applyPreset);

  const [section, setSection] = useState<SectionKey>("theme");
  const [saving, setSaving] = useState(false);
  const isPremium = useCustomizationUnlocked();

  // Initialise the editor when fresh customization arrives.
  // Hydrate so any missing fields (e.g. stores predating a migration) are
  // filled in from DEFAULT — guarantees the save payload validates.
  useEffect(() => {
    if (customization) init(store.id, hydrateCustomization(customization));
  }, [customization, init, store.id]);

  const handleSave = async () => {
    if (!present) return;
    setSaving(true);
    try {
      await storeApi.updateCustomization(store.id, present);
      // Refresh server-side cache so the next visit shows the new state.
      queryClient.invalidateQueries({
        queryKey: ["store", "by-slug", store.slug, "customization"],
      });
      toast.success("Customization saved");
      init(store.id, present);
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to save customization");
    } finally {
      setSaving(false);
    }
  };

  const handleLeave = () => {
    if (
      isDirty &&
      !window.confirm("You have unsaved changes. Discard them?")
    ) {
      return;
    }
    onBack();
  };

  if (loadingC || !present) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
          <h2 className="text-lg font-semibold">{store.name}</h2>
        </div>
        <p className="text-sm text-muted-foreground">Loading customization…</p>
      </div>
    );
  }

  const SectionForm = FORMS[section];

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 border-b bg-card px-4 py-2">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLeave}
            className="gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="text-sm">
            <span className="font-semibold">{store.name}</span>
            <span className="text-muted-foreground"> — Customize</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Select
            onValueChange={(v) => applyPreset(v as PresetName)}
            value=""
          >
            <SelectTrigger className="h-8 w-40 text-xs">
              <SelectValue placeholder="Apply preset…" />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(PRESETS).map((name) => {
                const locked = !isPremium && !FREE_PRESETS.includes(name);
                return (
                  <SelectItem
                    key={name}
                    value={name}
                    disabled={locked}
                    className={`text-xs ${locked ? "opacity-50" : ""}`}
                  >
                    {name.charAt(0) + name.slice(1).toLowerCase()}
                    {locked && " 🔒"}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="icon"
            onClick={undo}
            disabled={!canUndo}
            className="h-8 w-8"
            title="Undo"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={redo}
            disabled={!canRedo}
            className="h-8 w-8"
            title="Redo"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={reset}
            disabled={!isDirty}
            className="h-8 w-8"
            title="Discard changes"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>

          <Button
            size="sm"
            disabled={!isDirty || saving}
            onClick={handleSave}
            className="h-8"
          >
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      {/* Split content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left pane: section nav + form */}
        <div className="flex w-90 shrink-0 border-r">
          <nav className="w-32 shrink-0 border-r bg-muted/30 p-2">
            <ul className="space-y-1">
              {SECTIONS.map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => setSection(s.key)}
                    className={`w-full rounded px-2 py-1.5 text-left text-sm transition ${
                      section === s.key
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex-1 overflow-y-auto p-4">
            <SectionForm />
          </div>
        </div>

        {/* Right pane: live preview */}
        <div className="flex-1 overflow-y-auto bg-muted/20 p-4">
          {pageData ? (
            <EditorPreview store={pageData} />
          ) : (
            <p className="text-sm text-muted-foreground">Loading preview…</p>
          )}
        </div>
      </div>
    </div>
  );
}
