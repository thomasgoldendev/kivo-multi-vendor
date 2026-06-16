import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

// Cart with one item — the checkout call should map cart items to
// { productId, quantity } pairs and send them in a single request.
const mockItems = [
  {
    id: 1,
    name: "Cozy Mug",
    displayPrice: 20,
    salePrice: null,
    quantity: 2,
    storeId: 5,
    storeName: "Maker Co",
    thumbnailUrl: null,
  },
];
const clearCart = vi.fn();

vi.mock("@/stores/cart.store", () => ({
  useCartStore: () => ({ items: mockItems, clearCart }),
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: "buyer-1" } }),
}));
vi.mock("@/components/Navbar", () => ({ default: () => <nav /> }));
vi.mock("@/lib/stripe", () => ({ stripePromise: Promise.resolve({}) }));
// Replace Stripe's Elements provider and our PaymentForm with light stubs so the
// test can assert the step transition without loading Stripe.js.
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="elements">{children}</div>
  ),
}));
vi.mock("@/components/checkout/PaymentForm", () => ({
  default: ({ amountLabel }: { amountLabel: string }) => (
    <div data-testid="payment-form">Pay {amountLabel}</div>
  ),
}));
vi.mock("@/api/payment.api", () => ({
  paymentApi: { createCheckout: vi.fn() },
}));

import CheckoutPage from "./CheckoutPage";
import { paymentApi } from "@/api/payment.api";

const renderPage = () =>
  render(
    <MemoryRouter>
      <CheckoutPage />
    </MemoryRouter>,
  );

describe("CheckoutPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits the whole cart as one checkout and advances to the payment step", async () => {
    (paymentApi.createCheckout as Mock).mockResolvedValue({
      clientSecret: "cs_test_1",
      orderIds: [10],
    });

    renderPage();

    await userEvent.type(
      screen.getByLabelText("Street Address"),
      "1 Rue de la Liberte",
    );
    await userEvent.type(screen.getByLabelText("City"), "Tunis");
    await userEvent.type(screen.getByLabelText("State / Governorate"), "Tunis");
    await userEvent.type(screen.getByLabelText("ZIP / Postal Code"), "1000");

    await userEvent.click(
      screen.getByRole("button", { name: /continue to payment/i }),
    );

    await waitFor(() =>
      expect(paymentApi.createCheckout).toHaveBeenCalledTimes(1),
    );
    expect(paymentApi.createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [{ productId: 1, quantity: 2 }],
        city: "Tunis",
        country: "Tunisia",
      }),
    );

    // The payment step (stubbed) replaces the shipping form once we have a secret.
    expect(await screen.findByTestId("payment-form")).toBeInTheDocument();
  });
});
