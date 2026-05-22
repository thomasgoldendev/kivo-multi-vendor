import { useEditor } from "@craftjs/core";
import { Layers, MousePointerClick } from "lucide-react";

export function SettingsPanel() {
  const { selected, nodeName } = useEditor((state) => {
    const selectedIds = [...state.events.selected];
    if (selectedIds.length === 0) return { selected: null, nodeName: "" };
    const nodeId = selectedIds[0];
    const node = state.nodes[nodeId];
    return {
      selected: node,
      nodeName: node?.data?.displayName ?? node?.data?.name ?? "",
    };
  });

  // Get the settings component registered under craft.related.settings
  const { SettingsComponent } = useEditor((state) => {
    const selectedIds = [...state.events.selected];
    if (selectedIds.length === 0) return { SettingsComponent: null };
    const nodeId = selectedIds[0];
    const node = state.nodes[nodeId];
    const related = node?.related;
    return { SettingsComponent: related?.settings ?? null };
  });

  if (!selected || !SettingsComponent) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
        <MousePointerClick className="h-8 w-8 opacity-40" />
        <p className="text-sm">Click any section on the canvas to edit it</p>
        <div className="mt-4 w-full space-y-1 text-left text-xs">
          <p className="font-semibold text-foreground mb-2 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" /> Sections
          </p>
          {["Theme", "Banner", "Header", "Product Grid", "Sidebar", "Footer"].map((s) => (
            <div key={s} className="rounded px-2 py-1 hover:bg-muted text-muted-foreground">
              {s}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="sticky top-0 z-10 border-b bg-card px-4 py-2.5">
        <p className="text-sm font-semibold">{nodeName}</p>
        <p className="text-xs text-muted-foreground">Edit section properties</p>
      </div>
      <div className="p-4">
        <SettingsComponent />
      </div>
    </div>
  );
}
