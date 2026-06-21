import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircleIcon, MailCheckIcon } from "lucide-react";
import { requestPasswordReset } from "@/lib/auth-client";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    setError("");
    setSubmitting(true);
    // Better-Auth builds the link as <backend>/reset-password/:token?callbackURL=
    // and, after validating the token, redirects to this page with ?token=…
    const { error: reqError } = await requestPasswordReset({
      email: email.trim(),
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (reqError) {
      setError(reqError.message ?? "Something went wrong. Please try again.");
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 p-6">
      <Link
        to="/"
        className="text-xl font-bold tracking-tight text-foreground transition-opacity hover:opacity-80"
      >
        Cheebo
      </Link>
      <Card className="w-full max-w-sm">
        <CardHeader className={sent ? "items-center text-center" : "text-center"}>
          {sent && (
            <div
              aria-hidden="true"
              className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"
            >
              <MailCheckIcon className="size-6" />
            </div>
          )}
          <CardTitle className="text-xl">Forgot password</CardTitle>
          <CardDescription>
            {sent
              ? "Check your inbox for the next step."
              : "Enter your email and we'll send you a reset link."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                If an account exists for that email, we've sent a password
                reset link. Check your inbox.
              </p>
              <Button className="w-full" onClick={() => navigate("/login")}>
                Back to login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {error && (
                <Alert variant="destructive" aria-live="assertive">
                  <AlertCircleIcon />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Spinner />}
                {submitting ? "Sending…" : "Send reset link"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => navigate("/login")}
              >
                Back to login
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
