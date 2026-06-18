import { describe, it, expect, beforeEach } from "vitest";
import { useAuthStore, type AuthUser } from "./auth.store";

const user: AuthUser = { id: "u1", name: "Ann", email: "ann@example.com" };

describe("useAuthStore", () => {
  beforeEach(() => {
    useAuthStore.getState().clearUser();
  });

  it("starts unauthenticated with no user", () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it("setUser stores the user and marks the session authenticated", () => {
    useAuthStore.getState().setUser(user);
    const state = useAuthStore.getState();
    expect(state.user).toEqual(user);
    expect(state.isAuthenticated).toBe(true);
  });

  it("clearUser resets back to the unauthenticated state", () => {
    useAuthStore.getState().setUser(user);
    useAuthStore.getState().clearUser();
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });
});
