import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { CrownIcon, CheckIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { isPremium, premiumExpiresAt, cancelAtPeriodEnd, manageable } =
    useIsPremium();

  const handleManage = async () => {
    try {
      const { url } = await userApi.openBillingPortal();
      window.location.href = url;
    } catch (e) {
      toast.error(getApiError(e) ?? "Couldn't open the billing portal.");
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CrownIcon className="h-7 w-7" />
          </div>
          <h1 className="mt-6 text-2xl font-bold">Sign in to upgrade</h1>
          <p className="mt-2 text-muted-foreground">
            Premium unlocks every template and removes the per-store product
            limit. Sign in to get started.
          </p>
          <Button
            type="button"
            className="mt-8"
            size="lg"
            onClick={() => navigate("/login")}
          >
            Sign in
          </Button>
        </main>
      </div>
    );
  }

  if (isPremium) {
    const expiresAt = premiumExpiresAt ? new Date(premiumExpiresAt) : null;
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CrownIcon className="h-8 w-8" />
          </div>
          <Badge variant="secondary" className="mt-5 gap-1">
            <CrownIcon className="h-3 w-3" />
            Premium
          </Badge>
          <h1 className="mt-3 text-2xl font-bold">You're on Premium</h1>
          <p className="mt-2 text-muted-foreground">
            {cancelAtPeriodEnd ? "Cancels" : "Renews"}
            {expiresAt && (
              <>
                {" "}
                on <strong>{expiresAt.toLocaleDateString()}</strong>
              </>
            )}
            .
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            {manageable && (
              <Button type="button" onClick={handleManage}>
                Manage subscription
              </Button>
            )}
            <Button
              type="button"
              variant={manageable ? "outline" : "default"}
              onClick={() => navigate("/dashboard")}
            >
              Go to dashboard
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (user.role !== "SELLER") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CrownIcon className="h-7 w-7" />
          </div>
          <h1 className="mt-6 text-2xl font-bold">Premium is for sellers</h1>
          <p className="mt-2 text-muted-foreground">
            Premium unlocks store customization and templates. Open your store
            first, then subscribe to make it yours.
          </p>
          <Button
            type="button"
            className="mt-8"
            size="lg"
            onClick={() => navigate("/become-a-seller/rules")}
          >
            Become a seller
          </Button>
        </main>
      </div>
    );
  }

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const { url } = await userApi.createPremiumCheckout();
      window.location.href = url;
    } catch (e) {
      toast.error(getApiError(e) ?? "Couldn't start checkout. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-lg px-6 py-24">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CrownIcon className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl">Upgrade to Premium</CardTitle>
                <CardDescription>
                  Everything you need to grow your store.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <ul className="space-y-3">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-sm">{b}</span>
                </li>
              ))}
            </ul>

            <div className="flex items-baseline justify-between rounded-lg border bg-muted/40 px-4 py-3">
              <span className="text-sm text-muted-foreground">Billed monthly</span>
              <span>
                <span className="text-2xl font-bold">{PREMIUM_PRICE} TND</span>
                <span className="ml-1 text-sm text-muted-foreground">/ month</span>
              </span>
            </div>
          </CardContent>

          <CardFooter className="flex-col items-stretch gap-2">
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={handleSubscribe}
              disabled={loading}
            >
              <CrownIcon className="mr-2 h-4 w-4" />
              {loading ? "Starting checkout…" : "Subscribe"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Cancel anytime. Your benefits stay active until the period ends.
            </p>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
