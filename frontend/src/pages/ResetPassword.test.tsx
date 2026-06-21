import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

vi.mock("@/lib/auth-client", () => ({ resetPassword: vi.fn() }));

const navigateMock = vi.fn();
vi.mock("react-router-dom", async (importActual) => {
  const actual = await importActual<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => navigateMock };
});

import ResetPassword from "./ResetPassword";
import { resetPassword } from "@/lib/auth-client";

const resetMock = resetPassword as unknown as Mock;

const renderAt = (search: string) =>
  render(
    <MemoryRouter initialEntries={[`/reset-password${search}`]}>
      <ResetPassword />
    </MemoryRouter>,
  );

describe("ResetPassword (/reset-password)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetMock.mockResolvedValue({ data: { status: true }, error: null });
  });

  it("resets the password with the URL token and redirects to login", async () => {
    renderAt("?token=valid-token");

    await userEvent.type(screen.getByLabelText(/^new password/i), "newpass456");
    await userEvent.type(
      screen.getByLabelText(/confirm/i),
      "newpass456",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /reset password/i }),
    );

    expect(resetMock).toHaveBeenCalledWith({
      newPassword: "newpass456",
      token: "valid-token",
    });
    expect(navigateMock).toHaveBeenCalledWith("/login");
  });

  it("blocks submit when the passwords do not match", async () => {
    renderAt("?token=valid-token");

    await userEvent.type(screen.getByLabelText(/^new password/i), "newpass456");
    await userEvent.type(screen.getByLabelText(/confirm/i), "different999");
    await userEvent.click(
      screen.getByRole("button", { name: /reset password/i }),
    );

    expect(resetMock).not.toHaveBeenCalled();
    expect(screen.getByText(/do not match/i)).toBeInTheDocument();
  });

  it("blocks submit when the new password is too short", async () => {
    renderAt("?token=valid-token");

    await userEvent.type(screen.getByLabelText(/^new password/i), "short");
    await userEvent.type(screen.getByLabelText(/confirm/i), "short");
    await userEvent.click(
      screen.getByRole("button", { name: /reset password/i }),
    );

    expect(resetMock).not.toHaveBeenCalled();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
  });

  it("shows an invalid-link message with a way to request a new one when the token errored", () => {
    renderAt("?error=INVALID_TOKEN");

    expect(screen.getByText(/invalid or has expired/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /request a new link/i }),
    ).toBeInTheDocument();
    // No reset form is shown.
    expect(screen.queryByLabelText(/^new password/i)).not.toBeInTheDocument();
  });

  it("surfaces an error when the reset fails (expired token at submit)", async () => {
    resetMock.mockResolvedValue({
      data: null,
      error: { message: "invalid token" },
    });
    renderAt("?token=stale-token");

    await userEvent.type(screen.getByLabelText(/^new password/i), "newpass456");
    await userEvent.type(screen.getByLabelText(/confirm/i), "newpass456");
    await userEvent.click(
      screen.getByRole("button", { name: /reset password/i }),
    );

    expect(await screen.findByText(/invalid token/i)).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
