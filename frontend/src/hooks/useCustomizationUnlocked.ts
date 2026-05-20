import { useAuthStore } from "@/stores/auth.store";

/**
 * True when the current user has access to all premium customization
 * controls — either via an active premium subscription or by being an
 * admin (admins bypass premium checks on the backend too, so the UI
 * should match).
 *
 * Reads straight from the auth store so there's no API-loading flash
 * where badges appear briefly before the premium status is known.
 */
export function useCustomizationUnlocked(): boolean {
  const user = useAuthStore((s) => s.user);
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  return user.isPremium === true;
  // Note: server-side expiry is enforced by the PATCH endpoint, so we don't
  // re-check it client-side (avoids a non-pure Date.now() call in the hook).
}
