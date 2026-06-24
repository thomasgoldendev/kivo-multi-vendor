import { create } from "zustand";
import type {
  Section,
  SectionType,
  StoreCustomization,
} from "@/lib/customization/types";
import { PRESETS, type PresetName } from "@/lib/customization/presets";
import { createSection } from "@/lib/customization/sections";

const MAX_HISTORY = 50;

interface EditorState {
  /** The store currently being edited. */
  storeId: number | null;
  /** The customization currently shown in the preview & forms. */
  present: StoreCustomization | null;
  /** The customization as fetched from the server (used for the dirty check). */
  initial: StoreCustomization | null;
  /** Undo stack — newest first. */
  past: StoreCustomization[];
  /** Redo stack — newest first. */
  future: StoreCustomization[];
  /**
   * UI cursor for the currently-edited Rich text block. Rich text sections are
   * repeatable, so the shared settings form needs to know which instance is
   * active. Not part of the content history.
   */
  selectedRichTextId: string | null;

  /** Load fresh customization from the server. Resets history. */
  init: (storeId: number, c: StoreCustomization) => void;
  /** Replace one section. Pushes to past, clears future. */
  setSection: <K extends keyof StoreCustomization>(
    key: K,
    value: StoreCustomization[K],
  ) => void;
  /** Replace the entire customization (used by "Apply preset"). */
  replaceAll: (c: StoreCustomization) => void;
  /** Apply a named preset on top of the current state. */
  applyPreset: (name: PresetName) => void;
  /** Move a section to a new index. Pushes to past, clears future. */
  reorderSection: (fromIndex: number, toIndex: number) => void;
  /** Toggle a section's visibility by id. Pushes to past, clears future. */
  toggleSection: (id: string) => void;
  /** Replace a section's config by id. Pushes to past, clears future. */
  setSectionConfig: (id: string, config: Section["config"]) => void;
  /** Append a new section of the given type. Pushes to past, clears future. */
  addSection: (type: SectionType) => void;
  /** Remove a section by id. Pushes to past, clears future. */
  removeSection: (id: string) => void;
  /** Set the active Rich text block for the settings form (UI-only). */
  selectRichText: (id: string | null) => void;

  undo: () => void;
  redo: () => void;
  reset: () => void;

  /** True when the present differs from `initial`. */
  isDirty: () => boolean;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

function pushHistory(
  past: StoreCustomization[],
  current: StoreCustomization,
): StoreCustomization[] {
  const next = [current, ...past];
  return next.length > MAX_HISTORY ? next.slice(0, MAX_HISTORY) : next;
}

export const useCustomizationEditor = create<EditorState>((set, get) => ({
  storeId: null,
  present: null,
  initial: null,
  past: [],
  future: [],
  selectedRichTextId: null,

  init: (storeId, c) =>
    set({
      storeId,
      present: c,
      initial: c,
      past: [],
      future: [],
      selectedRichTextId: null,
    }),

  setSection: (key, value) =>
    set((s) => {
      if (!s.present) return s;
      return {
        past: pushHistory(s.past, s.present),
        present: { ...s.present, [key]: value },
        future: [],
      };
    }),

  replaceAll: (c) =>
    set((s) => ({
      past: s.present ? pushHistory(s.past, s.present) : s.past,
      present: c,
      future: [],
    })),

  applyPreset: (name) => {
    const preset = PRESETS[name];
    get().replaceAll(preset);
  },

  reorderSection: (fromIndex, toIndex) =>
    set((s) => {
      if (!s.present) return s;
      const sections = [...s.present.sections];
      if (
        fromIndex < 0 ||
        fromIndex >= sections.length ||
        toIndex < 0 ||
        toIndex >= sections.length ||
        fromIndex === toIndex
      ) {
        return s;
      }
      const [moved] = sections.splice(fromIndex, 1);
      sections.splice(toIndex, 0, moved);
      return {
        past: pushHistory(s.past, s.present),
        present: { ...s.present, sections },
        future: [],
      };
    }),

  toggleSection: (id) =>
    set((s) => {
      if (!s.present) return s;
      const sections = s.present.sections.map(
        (sec): Section =>
          sec.id === id ? { ...sec, enabled: !sec.enabled } : sec,
      );
      return {
        past: pushHistory(s.past, s.present),
        present: { ...s.present, sections },
        future: [],
      };
    }),

  setSectionConfig: (id, config) =>
    set((s) => {
      if (!s.present) return s;
      const sections = s.present.sections.map((sec): Section =>
        sec.id === id ? ({ ...sec, config } as Section) : sec,
      );
      return {
        past: pushHistory(s.past, s.present),
        present: { ...s.present, sections },
        future: [],
      };
    }),

  addSection: (type) =>
    set((s) => {
      if (!s.present) return s;
      // Singletons: at most one of each catalog section type.
      const isSingleton =
        type === "hero" ||
        type === "banner" ||
        type === "productGrid" ||
        type === "featuredProducts";
      if (isSingleton && s.present.sections.some((sec) => sec.type === type)) {
        return s;
      }
      return {
        past: pushHistory(s.past, s.present),
        present: {
          ...s.present,
          sections: [...s.present.sections, createSection(type)],
        },
        future: [],
      };
    }),

  removeSection: (id) =>
    set((s) => {
      if (!s.present) return s;
      const sections = s.present.sections.filter((sec) => sec.id !== id);
      if (sections.length === s.present.sections.length) return s;
      return {
        past: pushHistory(s.past, s.present),
        present: { ...s.present, sections },
        future: [],
        selectedRichTextId:
          s.selectedRichTextId === id ? null : s.selectedRichTextId,
      };
    }),

  selectRichText: (id) => set({ selectedRichTextId: id }),

  undo: () =>
    set((s) => {
      if (s.past.length === 0 || !s.present) return s;
      const [prev, ...rest] = s.past;
      return {
        past: rest,
        present: prev,
        future: [s.present, ...s.future],
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0 || !s.present) return s;
      const [next, ...rest] = s.future;
      return {
        past: [s.present, ...s.past],
        present: next,
        future: rest,
      };
    }),

  reset: () =>
    set((s) =>
      s.initial
        ? { present: s.initial, past: [], future: [] }
        : s,
    ),

  isDirty: () => {
    const { present, initial } = get();
    if (!present || !initial) return false;
    return JSON.stringify(present) !== JSON.stringify(initial);
  },

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,
}));
