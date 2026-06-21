import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircleIcon, CheckCircle2Icon, MailCheckIcon } from "lucide-react";
import { signUp, sendVerificationEmail } from "@/lib/auth-client";

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendError, setResendError] = useState("");
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleResend = async () => {
    setResendError("");
    setResendSuccess(false);
    const { error } = await sendVerificationEmail({
      email: formData.email,
      callbackURL: `${window.location.origin}/email-verified`,
    });
    if (error) {
      setResendError(error.message ?? "Failed to resend email");
      return;
    }
    setResendSuccess(true);
    setResendCooldown(60);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    const { error } = await signUp.email({
      name: formData.name,
      email: formData.email,
      password: formData.password,
      callbackURL: `${window.location.origin}/email-verified`,
    });
    setLoading(false);
    if (error) {
      setError(error.message ?? "Registration failed");
      return;
    }
    setEmailSent(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  if (emailSent) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 p-6">
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-foreground transition-opacity hover:opacity-80"
        >
          Cheebo
        </Link>
        <Card className="w-full max-w-sm">
          <CardHeader className="items-center text-center">
            <div
              aria-hidden="true"
              className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"
            >
              <MailCheckIcon className="size-6" />
            </div>
            <CardTitle className="text-xl">Check your email</CardTitle>
            <CardDescription>
              We sent a verification link to{" "}
              <span className="font-medium text-foreground">
                {formData.email}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Click the link in the email to activate your account. Check your
              spam folder if you don't see it.
            </p>
            {resendSuccess && (
              <Alert aria-live="polite">
                <CheckCircle2Icon className="text-green-600 dark:text-green-400" />
                <AlertDescription>Verification email resent!</AlertDescription>
              </Alert>
            )}
            {resendError && (
              <Alert variant="destructive" aria-live="assertive">
                <AlertCircleIcon />
                <AlertDescription>{resendError}</AlertDescription>
              </Alert>
            )}
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={handleResend}
              disabled={resendCooldown > 0}
            >
              {resendCooldown > 0
                ? `Resend email (${resendCooldown}s)`
                : "Resend verification email"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => navigate("/login")}
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 p-6">
      <Link
        to="/"
        className="text-xl font-bold tracking-tight text-foreground transition-opacity hover:opacity-80"
      >
        Cheebo
      </Link>
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Create your account</CardTitle>
          <CardDescription>Sign up for Cheebo</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                placeholder="Your name"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={handleChange}
              />
            </div>
            {error && (
              <Alert variant="destructive" aria-live="assertive">
                <AlertCircleIcon />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Spinner />}
              {loading ? "Creating account..." : "Create Account"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center border-t pt-6 text-sm text-muted-foreground">
          <span>
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              Sign in
            </Link>
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}
