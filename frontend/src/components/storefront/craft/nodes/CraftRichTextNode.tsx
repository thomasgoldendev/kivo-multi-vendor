import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import type { RichTextSection } from "@/lib/customization/types";
import RichTextBlock from "../../RichTextBlock";
import RichTextForm from "../../editor/RichTextForm";

export function CraftRichTextNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const sections = useCustomizationEditor((s) => s.present?.sections);
  const selectedRichTextId = useCustomizationEditor(
    (s) => s.selectedRichTextId,
  );
  const selectRichText = useCustomizationEditor((s) => s.selectRichText);

  const blocks = (sections ?? []).filter(
    (s): s is RichTextSection => s.type === "richText",
  );

  // No rich text blocks yet — nothing on the canvas.
  if (blocks.length === 0) return null;

  return (
    <div
      ref={(el) => {
        if (el) connect(el);
      }}
      data-section="Rich Text"
      className={`relative cursor-pointer transition-all ${
        isSelected
          ? "ring-2 ring-blue-500 ring-offset-1"
          : "hover:ring-1 hover:ring-blue-300"
      }`}
      title="Click a block to edit it"
    >
      <div className="space-y-4 px-6 py-6">
        {blocks.map((block) => {
          const active = block.id === selectedRichTextId;
          return (
            <div
              key={block.id}
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                selectRichText(block.id);
              }}
              className={`rounded-md border p-3 transition-colors ${
                active
                  ? "border-blue-400 bg-blue-50/40"
                  : "border-transparent hover:border-muted"
              } ${block.enabled ? "" : "opacity-40"}`}
            >
              {block.config.contentMd.trim() ? (
                <RichTextBlock config={block.config} />
              ) : (
                <p className="text-xs italic text-muted-foreground">
                  Empty text block — add content in the settings panel
                </p>
              )}
            </div>
          );
        })}
      </div>
      {isSelected && (
        <div className="absolute left-1 top-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Rich Text
        </div>
      )}
    </div>
  );
}

CraftRichTextNode.craft = {
  displayName: "Rich Text",
  related: { settings: RichTextForm },
};
