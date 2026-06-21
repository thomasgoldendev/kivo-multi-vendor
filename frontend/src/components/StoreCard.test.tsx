import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { placeholderStore } from "@/constants/placeholders";
import type { StoreSummary } from "@/api/store.api";
import StoreCard from "./StoreCard";

const baseStore: StoreSummary = {
  id: 1,
  slug: "maker-co",
  name: "Maker Co",
  description: "Handmade ceramics",
  logoUrl: null,
  thumbnailUrl: null,
  userId: "u1",
  currentStatus: "ACTIVE",
  aiReviewed: true,
  adminReviewed: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  statusLogs: [],
};

const renderCard = (
  store: Partial<StoreSummary> = {},
  variant?: "compact" | "full",
) =>
  render(
    <MemoryRouter>
      <StoreCard store={{ ...baseStore, ...store }} variant={variant} />
    </MemoryRouter>,
  );

const bannerSrcs = () =>
  screen.getAllByRole("img").map((img) => img.getAttribute("src"));

describe("StoreCard", () => {
  it("renders the store name", () => {
    renderCard();
    expect(screen.getByText("Maker Co")).toBeInTheDocument();
  });

  it("links to the store's slug page", () => {
    renderCard();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/stores/maker-co");
  });

  it("shows the description, falling back when it is empty (full variant)", () => {
    renderCard({ description: "" }, "full");
    expect(screen.getByText("No description available.")).toBeInTheDocument();
  });

  describe("item-count badge (compact variant)", () => {
    it("shows the product count when _count is provided", () => {
      renderCard({ _count: { products: 12 } }, "compact");
      expect(screen.getByText("12 items")).toBeInTheDocument();
    });

    it("omits the badge when _count is absent", () => {
      renderCard({}, "compact");
      expect(screen.queryByText(/items/)).not.toBeInTheDocument();
    });
  });

  describe("sale badge", () => {
    const activeSale = {
      saleEnabled: true,
      saleDiscountPercent: 25,
      saleEndsAt: "2999-01-01T00:00:00.000Z",
    };

    it("shows the discount when the sale is enabled, positive, and not expired", () => {
      renderCard(activeSale);
      expect(screen.getByText(/25%/)).toBeInTheDocument();
    });

    it("is hidden when the sale is disabled", () => {
      renderCard({ ...activeSale, saleEnabled: false });
      expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    });

    it("is hidden when the discount is zero", () => {
      renderCard({ ...activeSale, saleDiscountPercent: 0 });
      expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    });

    it("is hidden when the sale end date is in the past", () => {
      renderCard({ ...activeSale, saleEndsAt: "2000-01-01T00:00:00.000Z" });
      expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    });

    it("uses the custom label when one is set, otherwise the default", () => {
      renderCard({ ...activeSale, saleLabel: "Flash" });
      expect(screen.getByText(/Flash/)).toBeInTheDocument();

      renderCard(activeSale);
      expect(screen.getByText(/Sale/)).toBeInTheDocument();
    });
  });

  describe("image URL resolution", () => {
    it("passes an absolute http url straight through to the banner", () => {
      renderCard({ thumbnailUrl: "http://cdn.example.com/banner.png" });
      expect(bannerSrcs()).toContain("http://cdn.example.com/banner.png");
    });

    it("rewrites a bare/nested filename under /uploads/stores", () => {
      renderCard({ thumbnailUrl: "/tmp/nested/banner.png" });
      expect(bannerSrcs()).toContain("/uploads/stores/banner.png");
    });

    it("falls back to the logo when there is no thumbnail", () => {
      renderCard({ thumbnailUrl: null, logoUrl: "http://cdn.example.com/logo.png" });
      expect(bannerSrcs()).toContain("http://cdn.example.com/logo.png");
    });

    it("falls back to the placeholder when neither image is set", () => {
      renderCard({ thumbnailUrl: null, logoUrl: null });
      expect(bannerSrcs().every((src) => src === placeholderStore)).toBe(true);
    });
  });
});
