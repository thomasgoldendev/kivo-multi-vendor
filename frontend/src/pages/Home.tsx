import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome to Cheebo</CardTitle>
          <CardDescription>
            Marketplace & Food Delivery Platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Choose an option to get started
          </p>
          <div className="flex flex-col gap-2">
            <Button onClick={() => navigate("/login")} className="w-full">
              Login
            </Button>
            <Button
              onClick={() => navigate("/register")}
              variant="outline"
              className="w-full"
            >
              Register
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
