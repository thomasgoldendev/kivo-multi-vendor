import { Link } from "react-router-dom";
import { CrownIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";

export default function UpgradeSuccessPage() {
  const days = Number(import.meta.env.VITE_PREMIUM_DURATION_DAYS ?? 30);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-lg px-6 py-24 text-center">
        <CrownIcon className="mx-auto mb-4 h-16 w-16 text-amber-500" />
        <h1 className="text-2xl font-bold">Welcome to Premium!</h1>
        <p className="mt-2 text-muted-foreground">
          Your account has been upgraded for {days} days (until{" "}
          <strong>{expiresAt.toLocaleDateString()}</strong>). You now have
          access to all templates and unlimited products per store.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild>
            <Link to="/dashboard">Go to Dashboard</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
