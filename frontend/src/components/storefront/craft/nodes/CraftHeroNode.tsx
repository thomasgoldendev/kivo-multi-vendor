import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { findSection } from "@/lib/customization/sections";
import { FONT_STACK } from "@/lib/customization/types";
import HeroForm from "../../editor/HeroForm";

export function CraftHeroNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const heroSection = useCustomizationEditor((s) =>
    findSection(s.present, "hero"),
  );

  // No hero in the customization yet — nothing to render on the canvas.
  if (!heroSection) return null;

  const hero = heroSection.config;

  return (
    <div
      ref={(el) => {
        if (el) connect(el);
      }}
      data-section="Hero"
      className={`relative cursor-pointer transition-all ${
        isSelected
          ? "ring-2 ring-blue-500 ring-offset-1"
          : "hover:ring-1 hover:ring-blue-300"
      }`}
      title="Click to edit Hero"
    >
      {!heroSection.enabled ? (
        <div className="flex h-16 items-center justify-center border border-dashed bg-muted/30 text-xs text-muted-foreground">
          Hero hidden — click to enable
        </div>
      ) : (
        <div className="relative flex flex-col items-center gap-3 bg-muted/20 px-8 py-12 text-center">
          <h1
            className="text-3xl font-bold"
            style={{
              fontFamily: FONT_STACK[hero.headingFont],
              color: hero.headingColor,
            }}
          >
            {hero.heading || "Hero heading"}
          </h1>
          {hero.subheading && (
            <p className="max-w-xl text-sm opacity-80">{hero.subheading}</p>
          )}
          {hero.ctaLabel && (
            <span className="rounded-[var(--store-radius)] bg-[var(--store-primary)] px-5 py-2 text-sm font-semibold text-white">
              {hero.ctaLabel}
            </span>
          )}
        </div>
      )}
      {isSelected && (
        <div className="absolute left-1 top-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Hero
        </div>
      )}
    </div>
  );
}

CraftHeroNode.craft = {
  displayName: "Hero",
  related: { settings: HeroForm },
};
