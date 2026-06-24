import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PremiumBadge from "./PremiumBadge";

const renderBadge = (show: boolean) =>
  render(
    <MemoryRouter>
      <PremiumBadge show={show} />
    </MemoryRouter>,
  );

describe("PremiumBadge", () => {
  it("renders nothing when show is false", () => {
    const { container } = renderBadge(false);
    expect(container).toBeEmptyDOMElement();
  });

  it("is a link to the upgrade page when shown", () => {
    renderBadge(true);
    const link = screen.getByRole("link", { name: /premium|upgrade/i });
    expect(link).toHaveAttribute("href", "/upgrade");
  });

  it("opens the upgrade page in a new tab so editing is not lost", () => {
    renderBadge(true);
    const link = screen.getByRole("link", { name: /premium|upgrade/i });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });
});
