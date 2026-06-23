import { describe, it, expect } from "vitest";
import { hydrateCustomization } from "./hydrate";
import { PRESETS } from "./presets";

const DEFAULT = PRESETS.DEFAULT;

describe("hydrateCustomization", () => {
  it("fills chrome and sections from DEFAULT when given null", () => {
    const result = hydrateCustomization(null);

    expect(result.version).toBe(2);
    expect(result.theme).toEqual(DEFAULT.theme);
    expect(result.header).toEqual(DEFAULT.header);
    expect(result.footer).toEqual(DEFAULT.footer);
    expect(result.sections).toEqual(DEFAULT.sections);
  });

  it("pins the version to v2, ignoring a stale input version", () => {
    const result = hydrateCustomization({ version: 999 });
    expect(result.version).toBe(2);
  });

  it("merges a partial chrome section onto the defaults", () => {
    const result = hydrateCustomization({ theme: { primaryColor: "#ABCDEF" } });
    expect(result.theme.primaryColor).toBe("#ABCDEF");
    // Other theme fields still come from DEFAULT.
    expect(result.theme.radius).toBe(DEFAULT.theme.radius);
  });

  it("upgrades a legacy blob's banner and productGrid into sections", () => {
    const result = hydrateCustomization({
      version: 1,
      banner: { enabled: true, heading: "Hi" },
      productGrid: { columns: 4 },
    });
    expect(result.sections.map((s) => s.type)).toEqual([
      "banner",
      "productGrid",
    ]);
  });
});
