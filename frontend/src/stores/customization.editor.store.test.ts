import { describe, it, expect, beforeEach } from "vitest";
import { PRESETS } from "@/lib/customization/presets";
import { useCustomizationEditor } from "./customization.editor.store";

const DEFAULT = PRESETS.DEFAULT;
const MINIMAL = PRESETS.MINIMAL;
const MODERN = PRESETS.MODERN;

const reset = () =>
  useCustomizationEditor.setState({
    storeId: null,
    present: null,
    initial: null,
    past: [],
    future: [],
    selectedRichTextId: null,
  });

describe("useCustomizationEditor", () => {
  beforeEach(reset);

  describe("init", () => {
    it("loads the customization as both present and initial", () => {
      useCustomizationEditor.getState().init(7, DEFAULT);
      const s = useCustomizationEditor.getState();
      expect(s.storeId).toBe(7);
      expect(s.present).toBe(DEFAULT);
      expect(s.initial).toBe(DEFAULT);
    });

    it("resets the undo/redo history", () => {
      useCustomizationEditor.setState({ past: [MINIMAL], future: [MODERN] });
      useCustomizationEditor.getState().init(7, DEFAULT);
      const s = useCustomizationEditor.getState();
      expect(s.past).toEqual([]);
      expect(s.future).toEqual([]);
    });
  });

  describe("setSection", () => {
    beforeEach(() => useCustomizationEditor.getState().init(1, DEFAULT));

    it("replaces a single section without touching the others", () => {
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      const present = useCustomizationEditor.getState().present;
      expect(present?.theme).toBe(MINIMAL.theme);
      expect(present?.header).toBe(DEFAULT.header);
    });

    it("pushes the prior present onto the undo stack", () => {
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      const s = useCustomizationEditor.getState();
      expect(s.past).toHaveLength(1);
      expect(s.past[0]).toBe(DEFAULT);
    });

    it("clears the redo stack", () => {
      useCustomizationEditor.setState({ future: [MODERN] });
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      expect(useCustomizationEditor.getState().future).toEqual([]);
    });

    it("is a no-op when nothing has been loaded", () => {
      reset();
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      const s = useCustomizationEditor.getState();
      expect(s.present).toBeNull();
      expect(s.past).toEqual([]);
    });
  });

  describe("replaceAll", () => {
    it("swaps the entire customization and pushes the old one to history", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().replaceAll(MINIMAL);
      const s = useCustomizationEditor.getState();
      expect(s.present).toBe(MINIMAL);
      expect(s.past).toEqual([DEFAULT]);
      expect(s.future).toEqual([]);
    });

    it("does not push to history when there is no present yet", () => {
      useCustomizationEditor.getState().replaceAll(MINIMAL);
      const s = useCustomizationEditor.getState();
      expect(s.present).toBe(MINIMAL);
      expect(s.past).toEqual([]);
    });
  });

  describe("applyPreset", () => {
    it("replaces the present with the named preset", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().applyPreset("MODERN");
      expect(useCustomizationEditor.getState().present).toBe(PRESETS.MODERN);
    });

    it("records the previous state so the preset can be undone", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().applyPreset("MODERN");
      expect(useCustomizationEditor.getState().past).toEqual([DEFAULT]);
    });
  });

  describe("reorderSection", () => {
    beforeEach(() => useCustomizationEditor.getState().init(1, DEFAULT));

    it("moves a section to a new index", () => {
      const before = useCustomizationEditor
        .getState()
        .present!.sections.map((s) => s.type);
      useCustomizationEditor.getState().reorderSection(0, before.length - 1);
      const after = useCustomizationEditor
        .getState()
        .present!.sections.map((s) => s.type);
      expect(after[after.length - 1]).toBe(before[0]);
    });

    it("pushes the prior state so the move can be undone", () => {
      useCustomizationEditor.getState().reorderSection(0, 1);
      expect(useCustomizationEditor.getState().past[0]).toBe(DEFAULT);
      useCustomizationEditor.getState().undo();
      expect(
        useCustomizationEditor.getState().present!.sections.map((s) => s.type),
      ).toEqual(DEFAULT.sections.map((s) => s.type));
    });

    it("is a no-op for an out-of-range index", () => {
      useCustomizationEditor.getState().reorderSection(0, 99);
      expect(useCustomizationEditor.getState().past).toEqual([]);
    });
  });

  describe("toggleSection", () => {
    beforeEach(() => useCustomizationEditor.getState().init(1, DEFAULT));

    it("flips the enabled flag of the matching section", () => {
      const target = DEFAULT.sections[0];
      useCustomizationEditor.getState().toggleSection(target.id);
      const updated = useCustomizationEditor
        .getState()
        .present!.sections.find((s) => s.id === target.id);
      expect(updated?.enabled).toBe(!target.enabled);
    });

    it("undo restores the previous visibility", () => {
      const target = DEFAULT.sections[0];
      useCustomizationEditor.getState().toggleSection(target.id);
      useCustomizationEditor.getState().undo();
      const restored = useCustomizationEditor
        .getState()
        .present!.sections.find((s) => s.id === target.id);
      expect(restored?.enabled).toBe(target.enabled);
    });
  });

  describe("setSectionConfig", () => {
    beforeEach(() => useCustomizationEditor.getState().init(1, DEFAULT));

    it("replaces the matching section's config and records history", () => {
      const target = DEFAULT.sections[0];
      const newConfig = { ...target.config };
      useCustomizationEditor.getState().setSectionConfig(target.id, newConfig);
      const updated = useCustomizationEditor
        .getState()
        .present!.sections.find((s) => s.id === target.id);
      expect(updated?.config).toBe(newConfig);
      expect(useCustomizationEditor.getState().past[0]).toBe(DEFAULT);
    });

    it("undo restores the previous config", () => {
      const target = DEFAULT.sections[0];
      useCustomizationEditor
        .getState()
        .setSectionConfig(target.id, { ...target.config });
      useCustomizationEditor.getState().undo();
      const restored = useCustomizationEditor
        .getState()
        .present!.sections.find((s) => s.id === target.id);
      expect(restored?.config).toBe(target.config);
    });
  });

  describe("addSection", () => {
    beforeEach(() => useCustomizationEditor.getState().init(1, DEFAULT));

    it("appends a section of the given type with a unique id and pushes history", () => {
      const before = useCustomizationEditor.getState().present!.sections.length;
      useCustomizationEditor.getState().addSection("hero");
      const sections = useCustomizationEditor.getState().present!.sections;
      const added = sections[sections.length - 1];
      expect(sections).toHaveLength(before + 1);
      expect(added.type).toBe("hero");
      expect(added.id).toBeTruthy();
      expect(useCustomizationEditor.getState().past[0]).toBe(DEFAULT);
    });

    it("caps the Hero section at one (second add is a no-op)", () => {
      useCustomizationEditor.getState().addSection("hero");
      const afterFirst = useCustomizationEditor.getState().present!.sections
        .length;
      useCustomizationEditor.getState().addSection("hero");
      const afterSecond = useCustomizationEditor.getState().present!.sections
        .length;
      expect(afterSecond).toBe(afterFirst);
    });

    it("caps the Featured products section at one", () => {
      useCustomizationEditor.getState().addSection("featuredProducts");
      const afterFirst = useCustomizationEditor.getState().present!.sections
        .length;
      useCustomizationEditor.getState().addSection("featuredProducts");
      const afterSecond = useCustomizationEditor.getState().present!.sections
        .length;
      expect(afterSecond).toBe(afterFirst);
    });

    it("allows multiple Rich text sections (repeatable, not capped)", () => {
      const before = useCustomizationEditor.getState().present!.sections.length;
      useCustomizationEditor.getState().addSection("richText");
      useCustomizationEditor.getState().addSection("richText");
      const sections = useCustomizationEditor.getState().present!.sections;
      const richTextCount = sections.filter(
        (s) => s.type === "richText",
      ).length;
      expect(sections).toHaveLength(before + 2);
      expect(richTextCount).toBe(2);
      // Each instance gets its own id.
      const ids = sections
        .filter((s) => s.type === "richText")
        .map((s) => s.id);
      expect(new Set(ids).size).toBe(2);
    });
  });

  describe("selectRichText", () => {
    beforeEach(() => useCustomizationEditor.getState().init(1, DEFAULT));

    it("sets the selected rich text id (no history push)", () => {
      useCustomizationEditor.getState().selectRichText("rt-9");
      const s = useCustomizationEditor.getState();
      expect(s.selectedRichTextId).toBe("rt-9");
      expect(s.past).toEqual([]);
    });

    it("clears the cursor when the selected block is removed", () => {
      useCustomizationEditor.getState().addSection("richText");
      const rt = useCustomizationEditor
        .getState()
        .present!.sections.find((s) => s.type === "richText")!;
      useCustomizationEditor.getState().selectRichText(rt.id);
      useCustomizationEditor.getState().removeSection(rt.id);
      expect(useCustomizationEditor.getState().selectedRichTextId).toBeNull();
    });
  });

  describe("removeSection", () => {
    beforeEach(() => useCustomizationEditor.getState().init(1, DEFAULT));

    it("removes the section with the matching id and pushes history", () => {
      const target = DEFAULT.sections[0];
      useCustomizationEditor.getState().removeSection(target.id);
      const ids = useCustomizationEditor
        .getState()
        .present!.sections.map((s) => s.id);
      expect(ids).not.toContain(target.id);
      expect(useCustomizationEditor.getState().past[0]).toBe(DEFAULT);
    });

    it("is a no-op when the id is not found", () => {
      useCustomizationEditor.getState().removeSection("does-not-exist");
      expect(useCustomizationEditor.getState().past).toEqual([]);
    });
  });

  describe("undo / redo", () => {
    beforeEach(() => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
    });

    it("undo restores the previous present and moves the current to redo", () => {
      useCustomizationEditor.getState().undo();
      const s = useCustomizationEditor.getState();
      expect(s.present).toBe(DEFAULT);
      expect(s.past).toEqual([]);
      expect(s.future).toHaveLength(1);
      expect(s.future[0]?.theme).toBe(MINIMAL.theme);
    });

    it("redo re-applies the undone change", () => {
      useCustomizationEditor.getState().undo();
      useCustomizationEditor.getState().redo();
      const s = useCustomizationEditor.getState();
      expect(s.present?.theme).toBe(MINIMAL.theme);
      expect(s.future).toEqual([]);
      expect(s.past).toEqual([DEFAULT]);
    });

    it("undo is a no-op when the undo stack is empty", () => {
      reset();
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().undo();
      const s = useCustomizationEditor.getState();
      expect(s.present).toBe(DEFAULT);
      expect(s.future).toEqual([]);
    });

    it("redo is a no-op when the redo stack is empty", () => {
      const before = useCustomizationEditor.getState().present;
      useCustomizationEditor.getState().redo();
      expect(useCustomizationEditor.getState().present).toBe(before);
    });
  });

  describe("reset", () => {
    it("restores the initial customization and clears history", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      useCustomizationEditor.getState().reset();
      const s = useCustomizationEditor.getState();
      expect(s.present).toBe(DEFAULT);
      expect(s.past).toEqual([]);
      expect(s.future).toEqual([]);
    });

    it("is a no-op when nothing has been loaded", () => {
      useCustomizationEditor.getState().reset();
      expect(useCustomizationEditor.getState().present).toBeNull();
    });
  });

  describe("isDirty", () => {
    it("is false right after init", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      expect(useCustomizationEditor.getState().isDirty()).toBe(false);
    });

    it("is true once a section changes the value", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      expect(useCustomizationEditor.getState().isDirty()).toBe(true);
    });

    it("is false again after reset", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      useCustomizationEditor.getState().reset();
      expect(useCustomizationEditor.getState().isDirty()).toBe(false);
    });

    it("is false when nothing has been loaded", () => {
      expect(useCustomizationEditor.getState().isDirty()).toBe(false);
    });
  });

  describe("canUndo / canRedo", () => {
    it("both false right after init", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      const s = useCustomizationEditor.getState();
      expect(s.canUndo()).toBe(false);
      expect(s.canRedo()).toBe(false);
    });

    it("canUndo becomes true after an edit, canRedo after an undo", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      useCustomizationEditor.getState().setSection("theme", MINIMAL.theme);
      expect(useCustomizationEditor.getState().canUndo()).toBe(true);
      expect(useCustomizationEditor.getState().canRedo()).toBe(false);
      useCustomizationEditor.getState().undo();
      expect(useCustomizationEditor.getState().canUndo()).toBe(false);
      expect(useCustomizationEditor.getState().canRedo()).toBe(true);
    });
  });

  describe("history cap", () => {
    it("keeps at most 50 entries on the undo stack", () => {
      useCustomizationEditor.getState().init(1, DEFAULT);
      for (let i = 0; i < 60; i++) {
        useCustomizationEditor
          .getState()
          .setSection("theme", { ...DEFAULT.theme, primaryColor: `#${i}` });
      }
      expect(useCustomizationEditor.getState().past).toHaveLength(50);
    });
  });
});
