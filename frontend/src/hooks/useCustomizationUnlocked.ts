import { useAuthStore } from "@/stores/auth.store";
import { useIsPremium } from "./useIsPremium";

/**
 * True when the current user has access to all premium customization
 * controls — i.e., they have an active premium subscription.
 *
 * The customize panel is seller-only by design, so admin role does not
 * unlock premium controls (admins shouldn't be using this panel anyway;
 * a role guard in the panel itself prevents that).
 *
 * Reads from both the auth-store session (instant, no flash) AND the
 * `/user/premium-status` API hook (covers older sessions minted before
 * isPremium was wired into Better-Auth's additionalFields).
 */
export function useCustomizationUnlocked(): boolean {
  const user = useAuthStore((s) => s.user);
  const { isPremium } = useIsPremium();
  return user?.isPremium === true || isPremium === true;
}
