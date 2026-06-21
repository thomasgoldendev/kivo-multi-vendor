import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

let mockUser: { id: string; role?: string; isPremium?: boolean } | null = null;
const setUser = vi.fn();
let premium = {
  isPremium: false,
  premiumExpiresAt: null as string | null,
  cancelAtPeriodEnd: false,
  manageable: false,
  isLoading: false,
};

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: unknown; setUser: unknown }) => unknown) =>
    selector({ user: mockUser, setUser }),
}));
vi.mock("@/components/Navbar", () => ({ default: () => <nav /> }));
vi.mock("@/hooks/useIsPremium", () => ({ useIsPremium: () => premium }));
vi.mock("@/api/user.api", () => ({
  userApi: {
    createPremiumCheckout: vi.fn(),
    openBillingPortal: vi.fn(),
    getPremiumStatus: vi.fn(),
  },
}));

import UpgradePage from "./UpgradePage";
import { userApi } from "@/api/user.api";

const createPremiumCheckout = userApi.createPremiumCheckout as unknown as Mock;
const openBillingPortal = userApi.openBillingPortal as unknown as Mock;

const renderPage = () =>
  render(
    <MemoryRouter>
      <UpgradePage />
    </MemoryRouter>,
  );

describe("UpgradePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = null;
    premium = {
      isPremium: false,
      premiumExpiresAt: null,
      cancelAtPeriodEnd: false,
      manageable: false,
      isLoading: false,
    };
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { href: "" },
    });
  });

  it("prompts a signed-out visitor to sign in", () => {
    mockUser = null;
    renderPage();
    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
  });

  it("prompts a signed-in non-seller to become a seller", () => {
    mockUser = { id: "u1", role: "CUSTOMER", isPremium: false };
    renderPage();
    expect(screen.getByText(/become a seller/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /subscribe/i }),
    ).not.toBeInTheDocument();
  });

  it("lets a seller start checkout and redirects to Stripe", async () => {
    mockUser = { id: "u1", role: "SELLER", isPremium: false };
    createPremiumCheckout.mockResolvedValue({ url: "https://stripe/checkout" });
    renderPage();

    await userEvent.click(screen.getByRole("button", { name: /subscribe/i }));

    await waitFor(() =>
      expect(createPremiumCheckout).toHaveBeenCalledTimes(1),
    );
    expect(window.location.href).toBe("https://stripe/checkout");
  });

  const activeSubscriber = (extra: Partial<typeof premium> = {}) => {
    mockUser = { id: "u1", role: "SELLER", isPremium: true };
    premium = {
      isPremium: true,
      premiumExpiresAt: "2027-01-15T00:00:00.000Z",
      cancelAtPeriodEnd: false,
      manageable: true,
      isLoading: false,
      ...extra,
    };
  };

  it("shows a renewal date and a Manage button for an active subscriber", () => {
    activeSubscriber();
    renderPage();
    expect(screen.getByText(/renews/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /manage/i }),
    ).toBeInTheDocument();
  });

  it("shows a cancellation date when the subscription is set to cancel", () => {
    activeSubscriber({ cancelAtPeriodEnd: true });
    renderPage();
    expect(screen.getByText(/cancels/i)).toBeInTheDocument();
  });

  it("opens the billing portal from the Manage button", async () => {
    activeSubscriber();
    openBillingPortal.mockResolvedValue({ url: "https://stripe/portal" });
    renderPage();

    await userEvent.click(screen.getByRole("button", { name: /manage/i }));

    await waitFor(() => expect(openBillingPortal).toHaveBeenCalledTimes(1));
    expect(window.location.href).toBe("https://stripe/portal");
  });

  it("hides Manage for an admin-comped premium user", () => {
    activeSubscriber({ manageable: false });
    renderPage();
    expect(
      screen.queryByRole("button", { name: /manage/i }),
    ).not.toBeInTheDocument();
  });
});
