import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import type { AuthUser } from "@/stores/auth.store";
import { useCustomizationUnlocked } from "./useCustomizationUnlocked";

// The hook ORs two independent signals: the session user (instant) and the
// /user/premium-status query (covers older sessions). Stub both so each test
// drives a single combination of the truth table.
let mockUser: AuthUser | null = null;
let mockApiPremium = false;

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: AuthUser | null }) => unknown) =>
    selector({ user: mockUser }),
}));

vi.mock("./useIsPremium", () => ({
  useIsPremium: () => ({
    isPremium: mockApiPremium,
    premiumExpiresAt: null,
    isLoading: false,
  }),
}));

const user = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: "u1",
  name: "Sam",
  email: "sam@example.com",
  ...overrides,
});

describe("useCustomizationUnlocked", () => {
  beforeEach(() => {
    mockUser = null;
    mockApiPremium = false;
  });

  it("is locked when neither the session nor the API reports premium", () => {
    mockUser = user({ isPremium: false });
    const { result } = renderHook(() => useCustomizationUnlocked());
    expect(result.current).toBe(false);
  });

  it("unlocks when the session user is premium", () => {
    mockUser = user({ isPremium: true });
    const { result } = renderHook(() => useCustomizationUnlocked());
    expect(result.current).toBe(true);
  });

  it("unlocks when the API reports premium even if the session does not", () => {
    mockUser = user({ isPremium: false });
    mockApiPremium = true;
    const { result } = renderHook(() => useCustomizationUnlocked());
    expect(result.current).toBe(true);
  });

  it("is locked when there is no signed-in user", () => {
    mockUser = null;
    const { result } = renderHook(() => useCustomizationUnlocked());
    expect(result.current).toBe(false);
  });
});
