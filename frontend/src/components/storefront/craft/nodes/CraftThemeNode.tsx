import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { RADIUS_PX } from "@/lib/customization/types";
import ThemeForm from "../../editor/ThemeForm";

export function CraftThemeNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const theme = useCustomizationEditor((s) => s.present?.theme);

  if (!theme) return null;

  return (
    <div
      ref={(el) => { if (el) connect(el); }}
      className={`relative cursor-pointer rounded border p-3 transition-all ${
        isSelected ? "ring-2 ring-blue-500 border-blue-300" : "hover:ring-1 hover:ring-blue-300 border-dashed"
      }`}
      title="Click to edit Theme"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">
        Theme
      </p>
      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div
            className="h-5 w-5 rounded-full border shadow-sm"
            style={{ background: theme.primaryColor }}
          />
          <span className="font-mono text-muted-foreground">{theme.primaryColor}</span>
        </div>
        <span className="text-muted-foreground">
          Radius: <strong>{RADIUS_PX[theme.radius]}</strong>
        </span>
        <span className="text-muted-foreground">
          Font: <strong>{theme.fontHeading}</strong>
        </span>
      </div>
      {isSelected && (
        <div className="absolute top-1 right-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Theme
        </div>
      )}
    </div>
  );
}

CraftThemeNode.craft = {
  displayName: "Theme",
  related: { settings: ThemeForm },
};
