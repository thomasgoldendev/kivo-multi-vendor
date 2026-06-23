import { useEditor } from "@craftjs/core";
import {
  Palette,
  Megaphone,
  Image,
  Store,
  LayoutGrid,
  PanelLeft,
  AlignJustify,
  Sparkles,
  Plus,
  Trash2,
} from "lucide-react";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { findSection } from "@/lib/customization/sections";

const SECTIONS = [
  { displayName: "Theme",             icon: Palette,      label: "Theme" },
  { displayName: "Announcement Bar",  icon: Megaphone,    label: "Announcement" },
  { displayName: "Banner",            icon: Image,        label: "Banner" },
  { displayName: "Header",       icon: Store,        label: "Header" },
  { displayName: "Product Grid", icon: LayoutGrid,   label: "Product Grid" },
  { displayName: "Sidebar",      icon: PanelLeft,    label: "Sidebar" },
  { displayName: "Footer",       icon: AlignJustify, label: "Footer" },
] as const;

export function SectionsPanel() {
  const { actions, selectedDisplayName, nodeMap } = useEditor((state) => {
    const selected = [...state.events.selected][0];
    const selectedName = selected
      ? (state.nodes[selected]?.data?.displayName ?? state.nodes[selected]?.data?.name ?? "")
      : "";

    const map: Record<string, string> = {};
    for (const [id, node] of Object.entries(state.nodes)) {
      const name = node.data?.displayName ?? node.data?.name;
      if (name) map[name] = id;
    }

    return { selectedDisplayName: selectedName, nodeMap: map };
  });

  const heroSection = useCustomizationEditor((s) =>
    findSection(s.present, "hero"),
  );
  const addSection = useCustomizationEditor((s) => s.addSection);
  const removeSection = useCustomizationEditor((s) => s.removeSection);

  const handleSelect = (displayName: string) => {
    const nodeId = nodeMap[displayName];
    if (nodeId) {
      actions.selectNode(nodeId);
      // Scroll the canvas node into view
      const el = document.querySelector(`[data-section="${displayName}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-3 py-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Sections
        </p>
      </div>
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {SECTIONS.map(({ displayName, icon: Icon, label }) => {
          const isSelected = selectedDisplayName === displayName;
          return (
            <button
              key={displayName}
              type="button"
              onClick={() => handleSelect(displayName)}
              className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="border-t p-2">
        <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Add section
        </p>
        {heroSection ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleSelect("Hero")}
              className={`flex flex-1 items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                selectedDisplayName === "Hero"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Hero
            </button>
            <button
              type="button"
              onClick={() => removeSection(heroSection.id)}
              title="Remove hero"
              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addSection("hero")}
            className="flex w-full items-center gap-2.5 rounded-md border border-dashed px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            Add Hero
          </button>
        )}
      </div>
    </div>
  );
}
