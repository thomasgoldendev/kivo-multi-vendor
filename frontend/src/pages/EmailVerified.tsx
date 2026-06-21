import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2Icon } from "lucide-react";

export default function EmailVerified() {
  const navigate = useNavigate();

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
            <CheckCircle2Icon className="size-6" />
          </div>
          <CardTitle className="text-xl">Email verified!</CardTitle>
          <CardDescription>Your Cheebo account is now active.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground text-center">
            You can now log in and start using Cheebo.
          </p>
          <Button className="w-full" onClick={() => navigate("/")}>
            Go to Home
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
