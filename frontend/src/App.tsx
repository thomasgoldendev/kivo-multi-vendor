import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>shadcn/ui</CardTitle>
            <Badge variant="secondary">Working ✓</Badge>
          </div>
          <CardDescription>Component test for Cheebo</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="hello@cheebo.com" />
          </div>
          <p className="text-sm text-muted-foreground">
            Counter:{" "}
            <span className="font-semibold text-foreground">{count}</span>
          </p>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button onClick={() => setCount((c) => c + 1)}>Increment</Button>
          <Button variant="outline" onClick={() => setCount(0)}>
            Reset
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default App;
