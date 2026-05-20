import { create } from "zustand";
import type { StoreCustomization } from "@/lib/customization/types";
import { PRESETS, type PresetName } from "@/lib/customization/presets";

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

  init: (storeId, c) =>
    set({
      storeId,
      present: c,
      initial: c,
      past: [],
      future: [],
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
