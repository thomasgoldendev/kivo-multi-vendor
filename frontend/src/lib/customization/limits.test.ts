import { describe, it, expect } from "vitest";
import { isPaletteColor, FREE_PALETTE } from "./limits";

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
