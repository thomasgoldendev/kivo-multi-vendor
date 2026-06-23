import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { productApi } from "@/api/product.api";
import ProductSuggestions from "./ProductSuggestions";

vi.mock("@/api/product.api", () => ({
  productApi: { getSuggestions: vi.fn() },
}));

const getSuggestions = productApi.getSuggestions as unknown as Mock;

const card = (over: Record<string, unknown> = {}) => ({
  id: 2,
  name: "PowerA Controller",
  displayPrice: 35,
  stock: 5,
  store: { id: 9, slug: "store-x", name: "Store X" },
  thumbnail: null,
  ...over,
});

const renderSuggestions = (productId = 1) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ProductSuggestions productId={productId} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

describe("ProductSuggestions", () => {
  beforeEach(() => getSuggestions.mockReset());

  it("shows the better-deal card under a 'cheaper' heading when present", async () => {
    getSuggestions.mockResolvedValue({
      betterDeal: card({ id: 3, name: "Xbox Controller", displayPrice: 52 }),
      alternatives: [],
    });

    renderSuggestions(1);

    expect(await screen.findByText("Xbox Controller")).toBeInTheDocument();
    expect(screen.getByText(/cheaper/i)).toBeInTheDocument();
    expect(getSuggestions).toHaveBeenCalledWith(1);
  });

  it("shows alternative cards under an 'Alternatives' heading when present", async () => {
    getSuggestions.mockResolvedValue({
      betterDeal: null,
      alternatives: [card({ id: 4, name: "8BitDo Pro" })],
    });

    renderSuggestions(1);

    expect(await screen.findByText("8BitDo Pro")).toBeInTheDocument();
    expect(screen.getByText(/alternatives/i)).toBeInTheDocument();
  });

  it("renders nothing when there is no better deal and no alternatives", async () => {
    getSuggestions.mockResolvedValue({ betterDeal: null, alternatives: [] });

    const { container } = renderSuggestions(1);

    await waitFor(() => expect(getSuggestions).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("links the better-deal card to its product page", async () => {
    getSuggestions.mockResolvedValue({
      betterDeal: card({ id: 3, name: "Xbox Controller" }),
      alternatives: [],
    });

    renderSuggestions(1);

    const link = await screen.findByRole("link", { name: /Xbox Controller/i });
    expect(link).toHaveAttribute("href", "/product/3");
  });
});
