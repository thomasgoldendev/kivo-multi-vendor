import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProductCard from "./ProductCard";

const renderCard = (props: Parameters<typeof ProductCard>[0]) =>
  render(
    <MemoryRouter>
      <ProductCard {...props} />
    </MemoryRouter>,
  );

describe("ProductCard", () => {
  const baseProduct = {
    id: 1,
    name: "Cozy Mug",
    displayPrice: 19.99,
    stock: 10,
    thumbnail: { url: "/uploads/products/mug.png" },
  };

  it("renders the product name", () => {
    renderCard({ product: baseProduct });
    expect(screen.getByText("Cozy Mug")).toBeInTheDocument();
  });

  it("renders the display price formatted with TND", () => {
    renderCard({ product: baseProduct });
    expect(screen.getByText(/19\.99 TND/)).toBeInTheDocument();
  });

  it("renders the store name when provided", () => {
    renderCard({ product: baseProduct, storeName: "Maker Co" });
    expect(screen.getByText("Maker Co")).toBeInTheDocument();
  });

  it("does NOT show a sale badge when salePrice is null", () => {
    renderCard({ product: { ...baseProduct, salePrice: null } });
    expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument();
  });

  it("does NOT show a sale badge when salePrice equals displayPrice", () => {
    renderCard({ product: { ...baseProduct, salePrice: 19.99 } });
    expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument();
  });

  it("shows a discount badge with rounded % when salePrice is lower", () => {
    // 19.99 -> 15.99 ≈ 20% off
    renderCard({ product: { ...baseProduct, salePrice: 15.99 } });
    expect(screen.getByText("-20%")).toBeInTheDocument();
  });

  it("renders both prices when on sale (sale price highlighted + struck-through display)", () => {
    renderCard({ product: { ...baseProduct, salePrice: 15.99 } });
    expect(screen.getByText(/15\.99 TND/)).toBeInTheDocument();
    expect(screen.getByText(/19\.99 TND/)).toBeInTheDocument();
  });

  it("shows an Out of Stock overlay when stock is 0", () => {
    renderCard({ product: { ...baseProduct, stock: 0 } });
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
  });

  it("hides the sale badge for out-of-stock items even if a salePrice is set", () => {
    renderCard({
      product: { ...baseProduct, stock: 0, salePrice: 9.99 },
    });
    expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument();
  });

  it("uses /product/:id as the default link target", () => {
    renderCard({ product: baseProduct });
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/product/1");
  });

  it("uses the explicit href prop when provided", () => {
    renderCard({ product: baseProduct, href: "/store/shop/product/1" });
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/store/shop/product/1");
  });
});
