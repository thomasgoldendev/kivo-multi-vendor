import { useSearchParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { CheckCircle2Icon } from "lucide-react";

export default function OrderSuccessPage() {
  const [searchParams] = useSearchParams();
  const orderIdsParam = searchParams.get("orderIds");
  const orderIds = orderIdsParam ? orderIdsParam.split(",") : [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-lg px-6 py-24 text-center">
        <CheckCircle2Icon className="mx-auto mb-4 h-16 w-16 text-green-500" />
        <h1 className="text-2xl font-bold">
          {orderIds.length > 1 ? "Orders Placed!" : "Order Placed!"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {orderIds.length > 1
            ? `Your ${orderIds.length} orders (${orderIds.map((id) => `#${id}`).join(", ")}) have been successfully placed. Each store will confirm their order shortly.`
            : `Your order${orderIds[0] ? ` #${orderIds[0]}` : ""} has been successfully placed. The store will confirm it shortly.`}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild>
            <Link to="/products">Continue Shopping</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/dashboard">View My Orders</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
