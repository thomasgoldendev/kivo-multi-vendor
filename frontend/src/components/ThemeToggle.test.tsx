import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const setThemeMock = vi.fn();
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "system", setTheme: setThemeMock }),
}));

import { ThemeToggle } from "./ThemeToggle";

describe("ThemeToggle", () => {
  beforeEach(() => vi.clearAllMocks());

  it("offers Light, Dim and System and sets the chosen theme", async () => {
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole("button", { name: /theme/i }));

    await userEvent.click(screen.getByRole("menuitem", { name: /dim/i }));
    expect(setThemeMock).toHaveBeenCalledWith("dark");

    await userEvent.click(screen.getByRole("button", { name: /theme/i }));
    await userEvent.click(screen.getByRole("menuitem", { name: /light/i }));
    expect(setThemeMock).toHaveBeenCalledWith("light");

    await userEvent.click(screen.getByRole("button", { name: /theme/i }));
    await userEvent.click(screen.getByRole("menuitem", { name: /system/i }));
    expect(setThemeMock).toHaveBeenCalledWith("system");
  });
});
