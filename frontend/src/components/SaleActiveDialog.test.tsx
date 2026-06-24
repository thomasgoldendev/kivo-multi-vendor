import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import SaleActiveDialog from "./SaleActiveDialog";

const baseProps = {
  open: true,
  onOpenChange: vi.fn(),
  discount: 30,
  label: "Summer Sale",
  storeName: "Maker Co",
  endsAt: "",
};

describe("SaleActiveDialog", () => {
  it("confirms the sale is live with the discount and store when open", () => {
    render(<SaleActiveDialog {...baseProps} />);
    expect(screen.getByText(/sale is live/i)).toBeInTheDocument();
    expect(screen.getByText(/30% off/i)).toBeInTheDocument();
    expect(screen.getByText(/Maker Co/)).toBeInTheDocument();
  });

  it("shows the end date when one is set", () => {
    render(<SaleActiveDialog {...baseProps} endsAt="2026-07-01T12:00" />);
    expect(screen.getByText(/runs until/i)).toBeInTheDocument();
  });

  it("does not render the end-date line when there is no end date", () => {
    render(<SaleActiveDialog {...baseProps} endsAt="" />);
    expect(screen.queryByText(/runs until/i)).not.toBeInTheDocument();
  });

  it("renders nothing when closed", () => {
    render(<SaleActiveDialog {...baseProps} open={false} />);
    expect(screen.queryByText(/sale is live/i)).not.toBeInTheDocument();
  });
});
