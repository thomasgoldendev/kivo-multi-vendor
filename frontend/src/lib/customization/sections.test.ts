import { describe, it, expect } from "vitest";
import { createSection, findSection } from "./sections";
import type { FeaturedProductsSection, RichTextSection } from "./types";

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

  it("builds a richText section with free defaults and a fresh id", () => {
    const section = createSection("richText");

    expect(section.type).toBe("richText");
    expect(section.enabled).toBe(true);
    expect(section.id).toBeTruthy();

    const config = (section as RichTextSection).config;
    expect(config.columns).toBe(1);
    expect(config.dropCap).toBe(false);
    expect(config.font).toBe("inter");
  });
});

describe("findSection", () => {
  it("returns undefined for a missing customization", () => {
    expect(findSection(null, "featuredProducts")).toBeUndefined();
  });
});
