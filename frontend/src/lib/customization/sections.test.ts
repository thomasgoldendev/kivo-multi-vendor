import { describe, it, expect } from "vitest";
import { createSection, findSection } from "./sections";
import type { FeaturedProductsSection } from "./types";

describe("createSection", () => {
  it("builds a featuredProducts section with free defaults and a fresh id", () => {
    const section = createSection("featuredProducts");

    expect(section.type).toBe("featuredProducts");
    expect(section.enabled).toBe(true);
    expect(section.id).toBeTruthy();

    const config = (section as FeaturedProductsSection).config;
    expect(config.productIds).toEqual([]);
    expect(config.layout).toBe("grid");
    expect(config.cardStyle).toBe("basic");
    expect(config.accentBadge).toBe(false);
  });

  it("gives each created section a distinct id", () => {
    const a = createSection("featuredProducts");
    const b = createSection("featuredProducts");
    expect(a.id).not.toBe(b.id);
  });
});

describe("findSection", () => {
  it("returns undefined for a missing customization", () => {
    expect(findSection(null, "featuredProducts")).toBeUndefined();
  });
});
