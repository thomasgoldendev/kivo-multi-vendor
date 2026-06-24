import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { SortOption, StoreCard } from "@/api/product.api";
import type {
  BannerSection,
  FeaturedProductsSection,
  StoreCustomization,
} from "@/lib/customization/types";
import { PRESETS } from "@/lib/customization/presets";
import { createSection } from "@/lib/customization/sections";
import { CustomizationContext } from "@/components/storefront/customizationContext";
import UniversalTemplate from "./UniversalTemplate";

const baseProps = {
  store: undefined,
  categories: [],
  products: [],
  result: undefined,
  loading: false,
  page: 1,
  sort: "newest" as SortOption,
  selectedSubcategory: [],
  onPageChange: () => {},
  onSortChange: () => {},
  onSubcategoryChange: () => {},
  onClearFilters: () => {},
};

/** A v2 customization whose banner section carries a recognisable heading. */
const withBanner = (enabled: boolean): StoreCustomization => {
  const c = JSON.parse(JSON.stringify(PRESETS.DEFAULT)) as StoreCustomization;
  const banner = c.sections.find((s) => s.type === "banner") as BannerSection;
  banner.enabled = enabled;
  banner.config.heading = "Spring Drop";
  return c;
};

const renderWith = (
  customization: StoreCustomization,
  featuredProducts: StoreCard[] = [],
) =>
  render(
    <MemoryRouter>
      <CustomizationContext.Provider value={customization}>
        <UniversalTemplate {...baseProps} featuredProducts={featuredProducts} />
      </CustomizationContext.Provider>
    </MemoryRouter>,
  );

const withFeatured = (
  productIds: number[],
  enabled = true,
): StoreCustomization => {
  const c = JSON.parse(JSON.stringify(PRESETS.DEFAULT)) as StoreCustomization;
  const featured = createSection("featuredProducts") as FeaturedProductsSection;
  featured.enabled = enabled;
  featured.config.heading = "Staff picks";
  featured.config.productIds = productIds;
  c.sections.push(featured);
  return c;
};

const card = (id: number, name: string): StoreCard => ({
  id,
  name,
  displayPrice: 25,
  salePrice: null,
  stock: 5,
});

describe("UniversalTemplate (v2 sections)", () => {
  it("renders an enabled banner section's heading", () => {
    renderWith(withBanner(true));
    expect(screen.getByText("Spring Drop")).toBeInTheDocument();
  });

  it("omits the banner when its section is disabled", () => {
    renderWith(withBanner(false));
    expect(screen.queryByText("Spring Drop")).not.toBeInTheDocument();
  });

  it("renders an enabled hero section's heading and call-to-action", () => {
    const c = JSON.parse(JSON.stringify(PRESETS.DEFAULT)) as StoreCustomization;
    const hero = createSection("hero");
    if (hero.type === "hero") {
      hero.config.heading = "Hero Headline";
      hero.config.ctaLabel = "Buy now";
    }
    c.sections.push(hero);
    renderWith(c);
    expect(screen.getByText("Hero Headline")).toBeInTheDocument();
    expect(screen.getByText("Buy now")).toBeInTheDocument();
  });

  it("omits the hero when its section is disabled", () => {
    const c = JSON.parse(JSON.stringify(PRESETS.DEFAULT)) as StoreCustomization;
    const hero = createSection("hero");
    hero.enabled = false;
    if (hero.type === "hero") hero.config.heading = "Hidden Hero";
    c.sections.push(hero);
    renderWith(c);
    expect(screen.queryByText("Hidden Hero")).not.toBeInTheDocument();
  });

  it("renders the featured products heading and the picked live products", () => {
    renderWith(withFeatured([101, 102]), [
      card(101, "Alpha Mug"),
      card(102, "Beta Bag"),
    ]);
    expect(screen.getByText("Staff picks")).toBeInTheDocument();
    expect(screen.getByText("Alpha Mug")).toBeInTheDocument();
    expect(screen.getByText("Beta Bag")).toBeInTheDocument();
  });

  it("skips picked ids with no matching live product without breaking render", () => {
    renderWith(withFeatured([101, 999]), [card(101, "Alpha Mug")]);
    expect(screen.getByText("Staff picks")).toBeInTheDocument();
    expect(screen.getByText("Alpha Mug")).toBeInTheDocument();
  });

  it("omits the featured products section when disabled", () => {
    renderWith(withFeatured([101], false), [card(101, "Alpha Mug")]);
    expect(screen.queryByText("Staff picks")).not.toBeInTheDocument();
  });
});
