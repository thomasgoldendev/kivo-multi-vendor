import { describe, it, expect } from "vitest";
import { hydrateCustomization } from "./hydrate";
import { PRESETS } from "./presets";

type Section = Record<string, unknown>;
const asRecord = (v: unknown): Section => v as Section;

describe("hydrateCustomization", () => {
  const DEFAULT = asRecord(PRESETS.DEFAULT);

  it("fills every section from DEFAULT when given null", () => {
    const result = asRecord(hydrateCustomization(null));
    expect(result.version).toBe(DEFAULT.version);
    expect(result.theme).toEqual(DEFAULT.theme);
    expect(result.header).toEqual(DEFAULT.header);
    expect(result.footer).toEqual(DEFAULT.footer);
  });

  it("pins the version to the default, ignoring a stale input version", () => {
    const result = asRecord(hydrateCustomization({ version: 999 }));
    expect(result.version).toBe(DEFAULT.version);
  });

  it("merges a partial section onto the defaults", () => {
    const themeKey = Object.keys(asRecord(DEFAULT.theme))[0];
    const result = asRecord(
      hydrateCustomization({ theme: { [themeKey]: "OVERRIDDEN" } }),
    );
    expect(asRecord(result.theme)[themeKey]).toBe("OVERRIDDEN");
  });

  it("strips the removed showVerifiedBadge field from productGrid", () => {
    const result = asRecord(
      hydrateCustomization({ productGrid: { showVerifiedBadge: true } }),
    );
    expect(asRecord(result.productGrid).showVerifiedBadge).toBeUndefined();
  });
});
