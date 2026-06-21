import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen } from "@testing-library/react";

// MyPurchasesPanel reuses the shared MyOrdersHistory, which reads the
// current-user orders endpoint via this hook; mock it.
vi.mock("@/hooks/useMyOrders", () => ({ useMyOrders: vi.fn() }));

import MyPurchasesPanel from "./MyPurchasesPanel";
import { useMyOrders } from "@/hooks/useMyOrders";

describe("MyPurchasesPanel (seller dashboard)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useMyOrders as Mock).mockReturnValue({
      data: {
        data: [
          {
            id: 7,
            store: { name: "Craft Co" },
            createdAt: "2024-03-02T00:00:00Z",
            totalAmount: 12.5,
            status: "DELIVERED",
          },
        ],
        meta: { totalPages: 1 },
      },
      isLoading: false,
    });
  });

  it("shows the seller's personal purchases under a distinct 'My Purchases' heading", () => {
    render(<MyPurchasesPanel />);

    expect(
      screen.getByRole("heading", { name: /my purchases/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("#7")).toBeInTheDocument();
    expect(screen.getByText("Craft Co")).toBeInTheDocument();
  });
});
