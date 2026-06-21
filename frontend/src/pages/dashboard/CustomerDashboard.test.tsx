import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

// The account page is composed from three data hooks plus the chrome. We mock
// the hooks so each test can drive what Orders / Seller Application render,
// and stub the Navbar so we don't pull in the whole app shell.
vi.mock("@/hooks/useMyOrders", () => ({ useMyOrders: vi.fn() }));
vi.mock("@/hooks/useSellerApplication", () => ({
  useMySellerApplication: vi.fn(),
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: { name: string } }) => unknown) =>
    selector({ user: { name: "Amine" } }),
}));
vi.mock("@/components/Navbar", () => ({ default: () => <nav /> }));
// ProfilePanel has its own test + data hooks; stub it so this page test stays
// focused on the tab wiring.
vi.mock("@/components/profile/ProfilePanel", () => ({
  default: () => <div data-testid="profile-panel" />,
}));

import CustomerDashboard from "./CustomerDashboard";
import { useMyOrders } from "@/hooks/useMyOrders";
import { useMySellerApplication } from "@/hooks/useSellerApplication";

const renderPage = () =>
  render(
    <MemoryRouter>
      <CustomerDashboard />
    </MemoryRouter>,
  );

describe("CustomerDashboard (/my-account)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Sensible empty defaults; individual tests override as needed.
    (useMyOrders as Mock).mockReturnValue({ data: undefined, isLoading: false });
    (useMySellerApplication as Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
    });
  });

  it("renders the account as three tabs: Profile, Orders, Seller Application", () => {
    renderPage();

    expect(screen.getByRole("tab", { name: /profile/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /orders/i })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /seller application/i }),
    ).toBeInTheDocument();
  });

  it("shows the Profile tab selected by default with the profile panel", () => {
    renderPage();

    expect(screen.getByRole("tab", { name: /profile/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // Profile is the active panel, so the ProfilePanel is mounted while the
    // other tabs' panels are not.
    expect(screen.getByTestId("profile-panel")).toBeInTheDocument();
    expect(screen.queryByText("Order History")).not.toBeInTheDocument();
  });

  it("shows the existing paginated order history under the Orders tab", async () => {
    (useMyOrders as Mock).mockReturnValue({
      data: {
        data: [
          {
            id: 42,
            store: { name: "Maker Co" },
            createdAt: "2024-01-15T00:00:00Z",
            totalAmount: 59.9,
            status: "DELIVERED",
          },
        ],
        meta: { totalPages: 2 },
      },
      isLoading: false,
    });

    renderPage();
    await userEvent.click(screen.getByRole("tab", { name: /orders/i }));

    // The order row renders exactly as before the tab refactor.
    expect(screen.getByText("Order History")).toBeVisible();
    expect(screen.getByText("#42")).toBeInTheDocument();
    expect(screen.getByText("Maker Co")).toBeInTheDocument();
    expect(screen.getByText("59.90 TND")).toBeInTheDocument();

    // Pagination is still wired: clicking page 2 re-fetches that page.
    await userEvent.click(screen.getByRole("link", { name: "2" }));
    expect(useMyOrders).toHaveBeenCalledWith(2);
  });

  it("shows the existing seller-application status under the Seller Application tab", async () => {
    (useMySellerApplication as Mock).mockReturnValue({
      data: {
        status: "PENDING",
        adminNote: null,
        createdAt: "2024-02-01T00:00:00Z",
      },
      isLoading: false,
    });

    renderPage();
    await userEvent.click(
      screen.getByRole("tab", { name: /seller application/i }),
    );

    // The status banner renders unchanged from before the tab refactor.
    expect(screen.getByText("Under Review")).toBeVisible();
    expect(
      screen.getByText(/currently being reviewed by our team/i),
    ).toBeInTheDocument();
    // The "Become a Seller" CTA is not shown when an application exists.
    expect(screen.queryByText("Become a Seller")).not.toBeInTheDocument();
  });
});
