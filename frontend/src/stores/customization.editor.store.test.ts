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
