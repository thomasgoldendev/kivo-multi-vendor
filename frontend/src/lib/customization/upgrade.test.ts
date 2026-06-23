import { describe, it, expect } from "vitest";
import { upgradeCustomization } from "./upgrade";

/** A representative v1 customization (fixed-object shape, version 1). */
const v1 = () => ({
  version: 1,
  announcementBar: {
    enabled: false,
    text: "",
    background: "#111111",
    textColor: "#ffffff",
    link: null,
  },
  theme: {
    primaryColor: "#1E40AF",
    radius: "soft",
    fontHeading: "inter",
    fontBody: "inter",
  },
  header: {
    showLogo: true,
    logoSize: "md",
    sticky: false,
    background: "transparent",
    showBreadcrumbs: true,
  },
  banner: {
    enabled: true,
    imageUrl: null,
    overlay: "none",
    height: "medium",
    heading: "Summer",
    headingFont: "inter",
    headingColor: "#ffffff",
    align: "center",
  },
  sidebar: {
    enabled: true,
    width: "medium",
    background: "#ffffff",
    innerBackground: "#ffffff",
    textColor: "#111111",
    filterMode: "checkbox",
    showCategoryCounts: true,
    showPriceRange: true,
  },
  productGrid: {
    background: "transparent",
    columns: 3,
    cardStyle: "flat",
    aspectRatio: "1:1",
  },
  footer: { enabled: true, background: "transparent", contentMd: "", socialLinks: [] },
});

describe("upgradeCustomization (v1 -> v2)", () => {
  it("moves v1 banner and productGrid into an ordered sections array", () => {
    const result = upgradeCustomization(v1());

    expect(result.version).toBe(2);
    expect(result.sections.map((s) => s.type)).toEqual(["banner", "productGrid"]);
  });

  it("carries the v1 banner.enabled flag onto the section wrapper", () => {
    const raw = v1();
    raw.banner.enabled = false;

    const result = upgradeCustomization(raw);
    const banner = result.sections.find((s) => s.type === "banner");

    expect(banner?.enabled).toBe(false);
    // `enabled` no longer lives inside the banner config.
    expect(
      (banner?.config as unknown as Record<string, unknown>).enabled,
    ).toBeUndefined();
  });

  it("leaves an already-v2 customization unchanged (idempotent)", () => {
    const alreadyV2 = upgradeCustomization(v1());

    const result = upgradeCustomization(alreadyV2);

    expect(result.sections.map((s) => s.type)).toEqual(["banner", "productGrid"]);
    expect(result).toEqual(alreadyV2);
  });
});
