 // Mirror of backend src/common/customization/limits.ts
// Keep the two files in sync manually.

import type {
  AspectRatio,
  FilterMode,
  FontFamily,
  Radius,
} from "./types";

export const FREE_PALETTE: readonly string[] = [
  "#1E40AF",
  "#111111",
  "#16A34A",
  "#DC2626",
  "#D97706",
  "#9333EA",
];

export const FREE_FONTS: readonly FontFamily[] = ["inter", "system"];
export const FREE_RADII: readonly Radius[] = ["soft"];
export const FREE_FILTER_MODES: readonly FilterMode[] = ["checkbox"];
export const FREE_ASPECT_RATIOS: readonly AspectRatio[] = ["1:1"];
export const FREE_PRESETS: readonly string[] = ["DEFAULT", "MINIMAL"];

/**
 * Returns true if `current` value is free (so the user can keep editing
 * other things without unintentionally violating the constraint).
 * Used by forms that need to render values regardless of tier but
 * disable changes to non-allowed values for free accounts.
 */
export function isPaletteColor(hex: string): boolean {
  return FREE_PALETTE.includes(hex);
}
