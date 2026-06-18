import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useAuthStore } from "@/stores/auth.store";
import { useAuthStoreSync } from "./useAuthStoreSync";

// useSession is the only external input; the hook mirrors it into the real
// auth store, so the assertions read the actual store state.
type SessionState = { data: unknown; isPending: boolean };
let sessionState: SessionState = { data: null, isPending: false };

vi.mock("@/lib/auth-client", () => ({
  useSession: () => sessionState,
}));

const sessionUser = (overrides: Record<string, unknown> = {}) => ({
  data: { user: { id: "u1", name: "Sam", email: "sam@example.com", ...overrides } },
  isPending: false,
});

describe("useAuthStoreSync", () => {
  beforeEach(() => {
    sessionState = { data: null, isPending: false };
    useAuthStore.getState().clearUser();
  });

  it("does not touch the store while the session is still pending", () => {
    useAuthStore.getState().setUser({ id: "old", name: "Old", email: "old@x.io" });
    sessionState = { data: null, isPending: true };
    renderHook(() => useAuthStoreSync());
    // The stale user is left untouched rather than cleared mid-load.
    expect(useAuthStore.getState().user?.id).toBe("old");
  });

  it("mirrors a resolved session user into the store", async () => {
    sessionState = sessionUser({ role: "SELLER", isPremium: true, premiumExpiresAt: "2027-01-01" });
    renderHook(() => useAuthStoreSync());
    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(true));
    const user = useAuthStore.getState().user;
    expect(user).toMatchObject({
      id: "u1",
      email: "sam@example.com",
      role: "SELLER",
      isPremium: true,
      premiumExpiresAt: "2027-01-01",
    });
  });

  it("defaults isPremium to false when the session omits it", async () => {
    sessionState = sessionUser();
    renderHook(() => useAuthStoreSync());
    await waitFor(() => expect(useAuthStore.getState().user?.id).toBe("u1"));
    expect(useAuthStore.getState().user?.isPremium).toBe(false);
  });

  it("clears the store when the resolved session has no user", async () => {
    useAuthStore.getState().setUser({ id: "old", name: "Old", email: "old@x.io" });
    sessionState = { data: null, isPending: false };
    renderHook(() => useAuthStoreSync());
    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
