import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// ProfilePanel loads the full profile through these hooks; mock them so each
// test drives the rendered state and can assert the mutation calls.
vi.mock("@/hooks/useMyProfile", () => ({
  useMyProfile: vi.fn(),
  useUpdateMyProfile: vi.fn(),
  useUploadMyAvatar: vi.fn(),
}));
// Password changes go straight to Better-Auth client-side; mock it.
vi.mock("@/lib/auth-client", () => ({ changePassword: vi.fn() }));

import ProfilePanel from "./ProfilePanel";
import {
  useMyProfile,
  useUpdateMyProfile,
  useUploadMyAvatar,
} from "@/hooks/useMyProfile";
import { changePassword } from "@/lib/auth-client";

const changePasswordMock = changePassword as Mock;

const profile = {
  id: "u1",
  name: "Amine Ben Salah",
  email: "amine@example.com",
  emailVerified: true,
  phone: "+21622334455",
  image: null,
  role: "CUSTOMER",
  isPremium: true,
  premiumExpiresAt: "2999-01-01T00:00:00.000Z",
  createdAt: "2024-01-15T00:00:00.000Z",
};

const updateMutate = vi.fn();
const uploadMutate = vi.fn();

describe("ProfilePanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useMyProfile as Mock).mockReturnValue({
      data: profile,
      isLoading: false,
    });
    (useUpdateMyProfile as Mock).mockReturnValue({
      mutate: updateMutate,
      isPending: false,
    });
    (useUploadMyAvatar as Mock).mockReturnValue({
      mutate: uploadMutate,
      isPending: false,
    });
  });

  it("shows the read-only account details", () => {
    render(<ProfilePanel />);

    expect(screen.getByText("amine@example.com")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText(/premium/i)).toBeInTheDocument();
    expect(screen.getByText(/member since/i)).toHaveTextContent(/january 2024/i);
  });

  it("submits edited name and phone through the update mutation", async () => {
    render(<ProfilePanel />);

    const name = screen.getByLabelText(/name/i);
    const phone = screen.getByLabelText(/phone/i);
    await userEvent.clear(name);
    await userEvent.type(name, "Amine B.");
    await userEvent.clear(phone);
    await userEvent.type(phone, "+21699887766");
    await userEvent.click(screen.getByRole("button", { name: /save/i }));

    expect(updateMutate).toHaveBeenCalledTimes(1);
    expect((updateMutate.mock.calls[0] as unknown[])[0]).toEqual({
      name: "Amine B.",
      phone: "+21699887766",
    });
  });

  it("blocks submission and shows an error when the name is cleared", async () => {
    render(<ProfilePanel />);

    await userEvent.clear(screen.getByLabelText(/name/i));
    await userEvent.click(screen.getByRole("button", { name: /save/i }));

    expect(updateMutate).not.toHaveBeenCalled();
    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
  });

  it("changes the password and revokes other sessions on success", async () => {
    changePasswordMock.mockResolvedValue({ data: {}, error: null });
    render(<ProfilePanel />);

    await userEvent.type(
      screen.getByLabelText(/current password/i),
      "oldpass123",
    );
    await userEvent.type(screen.getByLabelText(/^new password/i), "newpass456");
    await userEvent.type(
      screen.getByLabelText(/confirm new password/i),
      "newpass456",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /change password/i }),
    );

    expect(changePasswordMock).toHaveBeenCalledWith({
      currentPassword: "oldpass123",
      newPassword: "newpass456",
      revokeOtherSessions: true,
    });
  });

  it("blocks the password change when the confirmation does not match", async () => {
    render(<ProfilePanel />);

    await userEvent.type(
      screen.getByLabelText(/current password/i),
      "oldpass123",
    );
    await userEvent.type(screen.getByLabelText(/^new password/i), "newpass456");
    await userEvent.type(
      screen.getByLabelText(/confirm new password/i),
      "mismatch999",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /change password/i }),
    );

    expect(changePasswordMock).not.toHaveBeenCalled();
    expect(screen.getByText(/do not match/i)).toBeInTheDocument();
  });

  it("surfaces an error when the current password is wrong", async () => {
    changePasswordMock.mockResolvedValue({
      data: null,
      error: { message: "Invalid password" },
    });
    render(<ProfilePanel />);

    await userEvent.type(
      screen.getByLabelText(/current password/i),
      "wrongpass1",
    );
    await userEvent.type(screen.getByLabelText(/^new password/i), "newpass456");
    await userEvent.type(
      screen.getByLabelText(/confirm new password/i),
      "newpass456",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /change password/i }),
    );

    expect(await screen.findByText(/invalid password/i)).toBeInTheDocument();
  });
});
