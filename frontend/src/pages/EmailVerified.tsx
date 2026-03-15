import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

export default function EmailVerified() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Email verified!</CardTitle>
          <CardDescription>Your Cheebo account is now active.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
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
