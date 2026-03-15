import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { signOut } from "@/lib/auth-client";
import { useAuthStoreSync } from "@/hooks/useAuthStoreSync";
import { useAuthStore } from "@/stores/auth.store";

export default function Home() {
  const navigate = useNavigate();
  const { session, isPending } = useAuthStoreSync();
  const authUser = useAuthStore((state) => state.user);
  const clearUser = useAuthStore((state) => state.clearUser);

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
          {isPending ? (
            <p className="text-sm text-muted-foreground">Loading session...</p>
          ) : session?.user ? (
            <>
              <p className="text-sm font-medium">Logged in as:</p>
              <pre className="text-xs bg-muted p-3 rounded-md overflow-auto whitespace-pre-wrap break-all">
                {JSON.stringify(
                  {
                    source: "zustand",
                    user: authUser,
                  },
                  null,
                  2,
                )}
              </pre>
              <pre className="text-xs bg-muted p-3 rounded-md overflow-auto whitespace-pre-wrap break-all">
                {JSON.stringify(session, null, 2)}
              </pre>
              <Button
                variant="destructive"
                className="w-full"
                onClick={async () => {
                  await signOut();
                  clearUser();
                  navigate("/");
                }}
              >
                Sign Out
              </Button>
            </>
          ) : (
            <>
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
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
