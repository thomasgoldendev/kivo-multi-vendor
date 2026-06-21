import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

// The request goes straight to Better-Auth client-side; mock it.
vi.mock("@/lib/auth-client", () => ({ requestPasswordReset: vi.fn() }));

import ForgotPassword from "./ForgotPassword";
import { requestPasswordReset } from "@/lib/auth-client";

const requestMock = requestPasswordReset as Mock;

const renderPage = () =>
  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>,
  );

describe("ForgotPassword (/forgot-password)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requestMock.mockResolvedValue({ data: { status: true }, error: null });
  });

  it("requests a reset link pointing at the reset page and shows a generic confirmation", async () => {
    renderPage();

    await userEvent.type(screen.getByLabelText(/email/i), "amine@example.com");
    await userEvent.click(
      screen.getByRole("button", { name: /send reset link/i }),
    );

    expect(requestMock).toHaveBeenCalledTimes(1);
    const arg = (requestMock.mock.calls[0] as unknown[])[0] as {
      email: string;
      redirectTo: string;
    };
    expect(arg.email).toBe("amine@example.com");
    expect(arg.redirectTo).toContain("/reset-password");

    // Enumeration-safe: the same confirmation regardless of account existence.
    expect(
      await screen.findByText(/if an account exists/i),
    ).toBeInTheDocument();
  });

  it("does not call the API when the email is empty", async () => {
    renderPage();

    await userEvent.click(
      screen.getByRole("button", { name: /send reset link/i }),
    );

    expect(requestMock).not.toHaveBeenCalled();
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
  });

  it("surfaces an error when the request fails", async () => {
    requestMock.mockResolvedValue({
      data: null,
      error: { message: "Something went wrong" },
    });
    renderPage();

    await userEvent.type(screen.getByLabelText(/email/i), "amine@example.com");
    await userEvent.click(
      screen.getByRole("button", { name: /send reset link/i }),
    );

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.queryByText(/if an account exists/i)).not.toBeInTheDocument();
  });
});
