import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

let premium = {
  isPremium: false,
  premiumExpiresAt: null as string | null,
  isLoading: false,
};

vi.mock("@/components/Navbar", () => ({ default: () => <nav /> }));
vi.mock("@/hooks/useIsPremium", () => ({ useIsPremium: () => premium }));

import UpgradeSuccessPage from "./UpgradeSuccessPage";

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <UpgradeSuccessPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("UpgradeSuccessPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    premium = { isPremium: false, premiumExpiresAt: null, isLoading: false };
  });

  it("shows an activating state until the subscription is confirmed", () => {
    premium = { isPremium: false, premiumExpiresAt: null, isLoading: false };
    renderPage();
    expect(screen.getByText(/activating/i)).toBeInTheDocument();
    expect(screen.queryByText(/welcome to premium/i)).not.toBeInTheDocument();
  });

  it("shows the welcome state once premium is active", () => {
    premium = {
      isPremium: true,
      premiumExpiresAt: "2027-01-01T00:00:00.000Z",
      isLoading: false,
    };
    renderPage();
    expect(screen.getByText(/welcome to premium/i)).toBeInTheDocument();
  });
});
