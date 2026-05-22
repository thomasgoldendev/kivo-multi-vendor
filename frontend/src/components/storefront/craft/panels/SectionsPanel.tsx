import { useEditor } from "@craftjs/core";
import {
  Palette,
  Megaphone,
  Image,
  Store,
  LayoutGrid,
  PanelLeft,
  AlignJustify,
} from "lucide-react";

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
    </div>
  );
}
