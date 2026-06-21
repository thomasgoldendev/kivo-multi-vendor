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

import ProfilePanel from "./ProfilePanel";
import {
  useMyProfile,
  useUpdateMyProfile,
  useUploadMyAvatar,
} from "@/hooks/useMyProfile";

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
});
