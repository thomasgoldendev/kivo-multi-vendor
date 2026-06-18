import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AuthUser } from "@/stores/auth.store";
import { userApi } from "@/api/user.api";
import { useIsPremium } from "./useIsPremium";

let mockUser: AuthUser | null = null;

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: AuthUser | null }) => unknown) =>
    selector({ user: mockUser }),
}));

vi.mock("@/api/user.api", () => ({
  userApi: { getPremiumStatus: vi.fn() },
}));

const getStatus = userApi.getPremiumStatus as unknown as Mock;

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

const signedIn: AuthUser = {
  id: "u1",
  name: "Sam",
  email: "sam@example.com",
};

describe("useIsPremium", () => {
  beforeEach(() => {
    mockUser = null;
    getStatus.mockReset();
  });

  it("returns non-premium defaults and skips the request when signed out", () => {
    mockUser = null;
    const { result } = renderHook(() => useIsPremium(), { wrapper });
    expect(result.current.isPremium).toBe(false);
    expect(result.current.premiumExpiresAt).toBeNull();
    expect(getStatus).not.toHaveBeenCalled();
  });

  it("fetches and surfaces the premium status for a signed-in user", async () => {
    mockUser = signedIn;
    getStatus.mockResolvedValue({
      isPremium: true,
      premiumExpiresAt: "2027-01-01T00:00:00.000Z",
    });
    const { result } = renderHook(() => useIsPremium(), { wrapper });
    await waitFor(() => expect(result.current.isPremium).toBe(true));
    expect(result.current.premiumExpiresAt).toBe("2027-01-01T00:00:00.000Z");
    expect(getStatus).toHaveBeenCalledTimes(1);
  });

  it("falls back to non-premium defaults when the API reports no premium", async () => {
    mockUser = signedIn;
    getStatus.mockResolvedValue({ isPremium: false, premiumExpiresAt: null });
    const { result } = renderHook(() => useIsPremium(), { wrapper });
    await waitFor(() => expect(getStatus).toHaveBeenCalledTimes(1));
    expect(result.current.isPremium).toBe(false);
    expect(result.current.premiumExpiresAt).toBeNull();
  });
});
