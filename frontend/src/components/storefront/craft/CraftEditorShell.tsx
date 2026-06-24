import { useState } from "react";
import { Editor, Frame, Element } from "@craftjs/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronLeft, Undo2, Redo2, RotateCcw, Sparkles, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { productApi } from "@/api/product.api";
import { getApiError } from "@/lib/api-error";
import { PRESETS, type PresetName } from "@/lib/customization/presets";
import { FREE_PRESETS, clampToFreeTier } from "@/lib/customization/limits";
import { useCustomizationUnlocked } from "@/hooks/useCustomizationUnlocked";
import { useUnsavedChangesWarning } from "@/hooks/useUnsavedChangesWarning";
import StoreThemeProvider from "@/components/storefront/StoreThemeProvider";
import { CraftEditorContext } from "./CraftEditorContext";
import { CraftRootContainer } from "./nodes/CraftRootContainer";
import { CraftAnnouncementBarNode } from "./nodes/CraftAnnouncementBarNode";
import { CraftThemeNode } from "./nodes/CraftThemeNode";
import { CraftBannerNode } from "./nodes/CraftBannerNode";
import { CraftHeroNode } from "./nodes/CraftHeroNode";
import { CraftFeaturedProductsNode } from "./nodes/CraftFeaturedProductsNode";
import { CraftRichTextNode } from "./nodes/CraftRichTextNode";
import { CraftHeaderNode } from "./nodes/CraftHeaderNode";
import { CraftProductGridNode } from "./nodes/CraftProductGridNode";
import { CraftSidebarNode } from "./nodes/CraftSidebarNode";
import { CraftFooterNode } from "./nodes/CraftFooterNode";
import { SectionsPanel } from "./panels/SectionsPanel";
import { SettingsPanel } from "./panels/SettingsPanel";
import { MOCK_CATEGORIES } from "./mockEditorData";
import AiRedesignDialog from "./AiRedesignDialog";
import type { StorePageData } from "@/api/store.api";

const RESOLVER = {
  CraftRootContainer,
  CraftAnnouncementBarNode,
  CraftThemeNode,
  CraftBannerNode,
  CraftHeroNode,
  CraftFeaturedProductsNode,
  CraftRichTextNode,
  CraftHeaderNode,
  CraftProductGridNode,
  CraftSidebarNode,
  CraftFooterNode,
};

interface Props {
  store: StoreSummary;
  pageData: StorePageData;
}

export default function CraftEditorShell({ store, pageData }: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const present = useCustomizationEditor((s) => s.present);
  const isDirty = useCustomizationEditor((s) => s.isDirty());
  const canUndo = useCustomizationEditor((s) => s.canUndo());
  const canRedo = useCustomizationEditor((s) => s.canRedo());
  const undo = useCustomizationEditor((s) => s.undo);
  const redo = useCustomizationEditor((s) => s.redo);
  const reset = useCustomizationEditor((s) => s.reset);
  const init = useCustomizationEditor((s) => s.init);
  const applyPreset = useCustomizationEditor((s) => s.applyPreset);
  const replaceAll = useCustomizationEditor((s) => s.replaceAll);
  const initial = useCustomizationEditor((s) => s.initial);
  const isPremium = useCustomizationUnlocked();

  // Premium accounts get the preset verbatim. Free accounts get a free-tier
  // clamp of it (premium styling falls back to the current saved values) so the
  // result is always savable — presets like MINIMAL carry premium values
  // (e.g. a sharp radius) that field-level gating would otherwise reject.
  const handleApplyPreset = (name: PresetName) => {
    if (isPremium) {
      applyPreset(name);
      return;
    }
    const base = initial ?? present ?? PRESETS[name];
    replaceAll(clampToFreeTier(PRESETS[name], base));
  };

  // Guard against losing edits to a browser refresh / tab close / external nav.
  useUnsavedChangesWarning(isDirty);

  // The seller's real catalog, used by the Featured products picker (so the
  // chosen ids are real) and to preview the grid with actual products.
  const { data: storeProducts } = useQuery({
    queryKey: ["store", store.id, "editor-products"],
    queryFn: () => productApi.getByStoreCards(store.id, 1, 100),
    enabled: store.id > 0,
  });
  const editorProducts = storeProducts?.data ?? [];

  const [saving, setSaving] = useState(false);
  const [redesignOpen, setRedesignOpen] = useState(false);

  const handleSave = async () => {
    if (!present) return;
    setSaving(true);
    try {
      await storeApi.updateCustomization(store.id, present);
      queryClient.invalidateQueries({ queryKey: ["store", "by-slug", store.slug, "customization"] });
      toast.success("Customization saved");
      init(store.id, present);
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleLeave = () => {
    if (isDirty && !window.confirm("You have unsaved changes. Discard them?")) return;
    navigate("/dashboard");
  };

  if (!present) return null;

  return (
    <CraftEditorContext.Provider value={{ store: pageData, categories: MOCK_CATEGORIES, products: editorProducts }}>
      <StoreThemeProvider customization={present} className="contents">
        <Editor resolver={RESOLVER}>
          <div className="flex h-screen flex-col bg-background">

            {/* ── Toolbar ─────────────────────────────────────────────── */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-card px-3 py-2 shadow-sm sm:px-4">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleLeave} className="gap-1">
                  <ChevronLeft className="h-4 w-4" />
                  Dashboard
                </Button>
                <div className="h-4 w-px bg-border" />
                <div className="text-sm">
                  <span className="font-semibold">{store.name}</span>
                  <span className="text-muted-foreground"> — Customize</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Select onValueChange={(v) => handleApplyPreset(v as PresetName)} value="">
                  <SelectTrigger className="h-8 w-32 text-xs sm:w-36">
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
                          <span className="flex items-center gap-1">
                            {name.charAt(0) + name.slice(1).toLowerCase()}
                            {locked && <Lock className="h-2.5 w-2.5" />}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 border-violet-300 text-violet-700 hover:bg-violet-50"
                  onClick={() => setRedesignOpen(true)}
                  title="Let AI redesign your store"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Redesign
                </Button>

                <Button variant="outline" size="icon" onClick={undo} disabled={!canUndo} className="h-8 w-8" title="Undo">
                  <Undo2 className="h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="icon" onClick={redo} disabled={!canRedo} className="h-8 w-8" title="Redo">
                  <Redo2 className="h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="icon" onClick={reset} disabled={!isDirty} className="h-8 w-8" title="Discard changes">
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" disabled={!isDirty || saving} onClick={handleSave} className="h-8">
                  {saving ? "Saving…" : "Save"}
                </Button>
              </div>
            </div>

            {/* ── Three-column layout ──────────────────────────────────── */}
            <div className="flex flex-1 overflow-hidden">

              {/* Left: Sections list */}
              <div className="w-36 shrink-0 border-r bg-card sm:w-40 lg:w-44">
                <SectionsPanel />
              </div>

              {/* Centre: Canvas */}
              <div className="min-w-0 flex-1 overflow-y-auto bg-muted/30 p-3 sm:p-6">
                <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border bg-card shadow-sm">
                  <Frame>
                    <Element is={CraftRootContainer} canvas>
                      <Element is={CraftAnnouncementBarNode} />
                    <Element is={CraftBannerNode} />
                      <Element is={CraftHeroNode} />
                      <Element is={CraftFeaturedProductsNode} />
                      <Element is={CraftHeaderNode} />
                      <div className="border-t" />
                      <Element is={CraftProductGridNode} />
                      <Element is={CraftRichTextNode} />
                      <Element is={CraftFooterNode} />
                      {/* Theme + Sidebar are invisible canvas nodes — selectable via Sections panel */}
                      <div className="hidden">
                        <Element is={CraftThemeNode} />
                        <Element is={CraftSidebarNode} />
                      </div>
                    </Element>
                  </Frame>
                </div>
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Click a section on the canvas or in the left panel to edit it
                </p>
              </div>

              {/* Right: Settings */}
              <div className="w-64 shrink-0 border-l bg-card sm:w-72 lg:w-80">
                <SettingsPanel />
              </div>

            </div>
          </div>
          <AiRedesignDialog
            open={redesignOpen}
            onOpenChange={setRedesignOpen}
            storeId={store.id}
            pageData={pageData}
          />
        </Editor>
      </StoreThemeProvider>
    </CraftEditorContext.Provider>
  );
}
