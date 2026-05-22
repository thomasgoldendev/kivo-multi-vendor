import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import AnnouncementBarForm from "../../editor/AnnouncementBarForm";

export function CraftAnnouncementBarNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const bar = useCustomizationEditor((s) => s.present?.announcementBar);

  if (!bar) return null;

  return (
    <div
      ref={(el) => { if (el) connect(el); }}
      data-section="Announcement Bar"
      className={`relative cursor-pointer transition-all ${
        isSelected ? "ring-2 ring-blue-500 ring-offset-1" : "hover:ring-1 hover:ring-blue-300"
      }`}
      title="Click to edit Announcement Bar"
    >
      {!bar.enabled || !bar.text ? (
        <div className="flex h-8 items-center justify-center bg-muted/30 text-xs text-muted-foreground border border-dashed">
          Announcement bar hidden — click to enable
        </div>
      ) : (
        <div
          className="w-full py-2 px-4 text-center text-sm font-medium"
          style={{ background: bar.background, color: bar.textColor }}
        >
          {bar.text}
        </div>
      )}
      {isSelected && (
        <div className="absolute top-1 left-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Announcement Bar
        </div>
      )}
    </div>
  );
}

CraftAnnouncementBarNode.craft = {
  displayName: "Announcement Bar",
  related: { settings: AnnouncementBarForm },
};
