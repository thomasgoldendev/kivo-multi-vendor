import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { CrownIcon, CheckIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth.store";
import { userApi } from "@/api/user.api";
import { useIsPremium } from "@/hooks/useIsPremium";

const PREMIUM_PRICE = Number(import.meta.env.VITE_PREMIUM_PRICE_TND ?? 30);

const BENEFITS = [
  "Unlock all store templates (Professional & Modern)",
  "Remove the 10-product limit per store",
  "Priority support",
];

export default function UpgradePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { isPremium, premiumExpiresAt } = useIsPremium();

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto max-w-lg px-6 py-24 text-center">
          <p className="text-muted-foreground">
            Please sign in to upgrade your account.
          </p>
        </main>
      </div>
    );
  }

  if (user.isPremium) {
    const expiresAt = premiumExpiresAt ? new Date(premiumExpiresAt) : null;
    const isExpired = expiresAt ? expiresAt < new Date() : false;

    if (isPremium && !isExpired) {
      return (
        <div className="min-h-screen bg-background">
          <Navbar />
          <main className="mx-auto max-w-lg px-6 py-24 text-center">
            <CrownIcon className="mx-auto mb-4 h-16 w-16 text-amber-500" />
            <h1 className="text-2xl font-bold">You're Premium!</h1>
            <p className="mt-2 text-muted-foreground">
              Your subscription is active
              {expiresAt && (
                <>
                  {" "}
                  until <strong>{expiresAt.toLocaleDateString()}</strong>
                </>
              )}
              .
            </p>
            <Button className="mt-6" onClick={() => navigate("/dashboard")}>
              Go to Dashboard
            </Button>
          </main>
        </div>
      );
    }
  }

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      await userApi.upgradePremium();
      setUser({ ...user, isPremium: true });
      navigate("/upgrade-success");
    } catch (e) {
      toast.error(
        getApiError(e) ?? "Failed to upgrade. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-lg px-6 py-24">
        <div className="rounded-xl border bg-card p-8 text-center shadow-sm">
          <CrownIcon className="mx-auto mb-4 h-12 w-12 text-amber-500" />
          <h1 className="text-2xl font-bold">Upgrade to Premium</h1>
          <p className="mt-2 text-muted-foreground">
            Unlock all features for your store.
          </p>

          <div className="mt-6 text-left space-y-3">
            {BENEFITS.map((b) => (
              <div key={b} className="flex items-start gap-2">
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                <span className="text-sm">{b}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-lg bg-muted p-4">
            <span className="text-3xl font-bold">{PREMIUM_PRICE} TND</span>
            <span className="text-muted-foreground ml-1">/ month</span>
          </div>

          <Button
            size="lg"
            className="mt-6 w-full bg-amber-500 hover:bg-amber-600 text-white"
            onClick={handleUpgrade}
            disabled={loading}
          >
            {loading ? "Processing..." : "Upgrade Now"}
          </Button>
        </div>
      </main>
    </div>
  );
}
