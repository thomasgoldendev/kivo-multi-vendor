import { describe, it, expect } from "vitest";
import { isPaletteColor, FREE_PALETTE, clampToFreeTier } from "./limits";
import { PRESETS } from "./presets";
import { findSection } from "./sections";

describe("customization limits", () => {
  it("accepts every colour in the free palette", () => {
    for (const hex of FREE_PALETTE) {
      expect(isPaletteColor(hex)).toBe(true);
    }
  });

  it("rejects colours outside the free palette", () => {
    expect(isPaletteColor("#000000")).toBe(false);
    expect(isPaletteColor("#abcdef")).toBe(false);
  });
});

describe("clampToFreeTier", () => {
  it("clamps a premium preset's allow-listed fields to free values", () => {
    const clamped = clampToFreeTier(PRESETS.MINIMAL, PRESETS.DEFAULT);
    // MINIMAL uses a premium (sharp) radius; clamp falls back to the free value.
    expect(clamped.theme.radius).toBe("soft");
  });

  it("preserves the current banner (a free account cannot restyle it)", () => {
    const clamped = clampToFreeTier(PRESETS.MINIMAL, PRESETS.DEFAULT);
    const curBanner = findSection(PRESETS.DEFAULT, "banner");
    const clampedBanner = findSection(clamped, "banner");
    expect(clampedBanner?.config).toEqual(curBanner?.config);
  });

  it("does not mutate the input design", () => {
    const snapshot = JSON.stringify(PRESETS.MINIMAL);
    clampToFreeTier(PRESETS.MINIMAL, PRESETS.DEFAULT);
    expect(JSON.stringify(PRESETS.MINIMAL)).toBe(snapshot);
  });
});
