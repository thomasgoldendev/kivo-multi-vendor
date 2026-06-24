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
  Star,
  FileText,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import type { RichTextSection, SectionType } from "@/lib/customization/types";

const SECTIONS = [
  { displayName: "Theme",             icon: Palette,      label: "Theme" },
  { displayName: "Announcement Bar",  icon: Megaphone,    label: "Announcement" },
  { displayName: "Banner",            icon: Image,        label: "Banner" },
  { displayName: "Header",       icon: Store,        label: "Header" },
  { displayName: "Product Grid", icon: LayoutGrid,   label: "Product Grid" },
  { displayName: "Sidebar",      icon: PanelLeft,    label: "Sidebar" },
  { displayName: "Footer",       icon: AlignJustify, label: "Footer" },
] as const;

/** Optional content sections the seller can add/remove from the catalog. */
const CATALOG: {
  type: SectionType;
  displayName: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { type: "hero", displayName: "Hero", label: "Hero", icon: Sparkles },
  {
    type: "featuredProducts",
    displayName: "Featured Products",
    label: "Featured Products",
    icon: Star,
  },
];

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

  const sections = useCustomizationEditor((s) => s.present?.sections);
  const addSection = useCustomizationEditor((s) => s.addSection);
  const removeSection = useCustomizationEditor((s) => s.removeSection);
  const reorderSection = useCustomizationEditor((s) => s.reorderSection);
  const selectRichText = useCustomizationEditor((s) => s.selectRichText);
  const selectedRichTextId = useCustomizationEditor(
    (s) => s.selectedRichTextId,
  );

  const richTextSections = (sections ?? []).filter(
    (s): s is RichTextSection => s.type === "richText",
  );

  const handleSelect = (displayName: string) => {
    const nodeId = nodeMap[displayName];
    if (nodeId) {
      actions.selectNode(nodeId);
      // Scroll the canvas node into view
      const el = document.querySelector(`[data-section="${displayName}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleAddRichText = () => {
    addSection("richText");
    const latest = useCustomizationEditor.getState().present?.sections;
    const added = latest?.filter((s) => s.type === "richText").at(-1);
    if (added) {
      selectRichText(added.id);
      handleSelect("Rich Text");
    }
  };

  const handleSelectRichText = (id: string) => {
    selectRichText(id);
    handleSelect("Rich Text");
  };

  const moveRichText = (id: string, dir: -1 | 1) => {
    const all = sections ?? [];
    const index = all.findIndex((s) => s.id === id);
    if (index === -1) return;
    reorderSection(index, index + dir);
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

      <div className="border-t p-2 space-y-1">
        <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Add section
        </p>
        {CATALOG.map(({ type, displayName, label, icon: Icon }) => {
          const existing = sections?.find((s) => s.type === type);
          return existing ? (
            <div key={type} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleSelect(displayName)}
                className={`flex flex-1 items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                  selectedDisplayName === displayName
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {label}
              </button>
              <button
                type="button"
                onClick={() => removeSection(existing.id)}
                title={`Remove ${label}`}
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              key={type}
              type="button"
              onClick={() => addSection(type)}
              className="flex w-full items-center gap-2.5 rounded-md border border-dashed px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Add {label}
            </button>
          );
        })}

        {/* Rich text is repeatable: add many, reorder, remove each. */}
        {richTextSections.map((rt, i) => (
          <div key={rt.id} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleSelectRichText(rt.id)}
              className={`flex flex-1 items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                selectedRichTextId === rt.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              Text block {i + 1}
            </button>
            <button
              type="button"
              onClick={() => moveRichText(rt.id, -1)}
              disabled={i === 0}
              title="Move up"
              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveRichText(rt.id, 1)}
              disabled={i === richTextSections.length - 1}
              title="Move down"
              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => removeSection(rt.id)}
              title="Remove block"
              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={handleAddRichText}
          className="flex w-full items-center gap-2.5 rounded-md border border-dashed px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          Add Rich text
        </button>
      </div>
    </div>
  );
}
