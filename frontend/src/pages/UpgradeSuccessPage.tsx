import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CrownIcon, Loader2Icon } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useIsPremium } from "@/hooks/useIsPremium";

export default function UpgradeSuccessPage() {
  const queryClient = useQueryClient();
  const { isPremium } = useIsPremium();

  // The webhook is the source of truth and may land a moment after Stripe
  // redirects back. Refetch on mount and keep polling until premium activates,
  // so the page reflects activation without a manual refresh.
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["premium-status"] });
    if (isPremium) return;
    const id = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["premium-status"] });
    }, 3000);
    return () => clearInterval(id);
  }, [isPremium, queryClient]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
        {!isPremium ? (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Loader2Icon className="h-7 w-7 animate-spin motion-reduce:animate-none" />
            </div>
            <h1 className="mt-6 text-2xl font-bold">
              Activating your subscription…
            </h1>
            <p className="mt-2 text-muted-foreground">
              Thanks for subscribing! We're confirming your payment with Stripe.
              This usually takes just a few seconds.
            </p>
          </>
        ) : (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CrownIcon className="h-8 w-8" />
            </div>
            <Badge variant="secondary" className="mt-5 gap-1">
              <CrownIcon className="h-3 w-3" />
              Premium
            </Badge>
            <h1 className="mt-3 text-2xl font-bold">Welcome to Premium</h1>
            <p className="mt-2 text-muted-foreground">
              Your subscription is active. You now have access to every template
              and unlimited products per store.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button asChild>
                <Link to="/dashboard">Go to dashboard</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/products">Browse the marketplace</Link>
              </Button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
