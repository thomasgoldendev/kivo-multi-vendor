import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import SidebarForm from "../../editor/SidebarForm";

// Sidebar is embedded inside CraftProductGridNode visually.
// This node exists as a standalone selectable node in the panel.
export function CraftSidebarNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const sidebar = useCustomizationEditor((s) => s.present?.sidebar);

  if (!sidebar) return null;

  return (
    <div
      ref={(el) => { if (el) connect(el); }}
      className={`relative cursor-pointer rounded border p-3 transition-all ${
        isSelected ? "ring-2 ring-blue-500 border-blue-300" : "hover:ring-1 hover:ring-blue-300 border-dashed"
      }`}
      title="Click to edit Sidebar / Filters"
      style={{ background: sidebar.background, color: sidebar.textColor }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-50 mb-2">
        Sidebar / Filters
      </p>
      <div className="flex flex-wrap gap-3 text-xs opacity-70">
        <span>Enabled: <strong>{sidebar.enabled ? "Yes" : "No"}</strong></span>
        <span>Width: <strong>{sidebar.width}</strong></span>
        <span>Filter mode: <strong>{sidebar.filterMode}</strong></span>
      </div>
      {isSelected && (
        <div className="absolute top-1 right-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Sidebar
        </div>
      )}
    </div>
  );
}

CraftSidebarNode.craft = {
  displayName: "Sidebar",
  related: { settings: SidebarForm },
};
