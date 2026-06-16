import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2Icon,
  Loader2Icon,
  XCircleIcon,
} from "lucide-react";
import { orderApi } from "@/api/order.api";

export default function OrderSuccessPage() {
  const [searchParams] = useSearchParams();
  const orderIdsParam = searchParams.get("orderIds");
  const orderIds = orderIdsParam
    ? orderIdsParam.split(",").filter(Boolean)
    : [];
  const firstId = orderIds[0] ? Number(orderIds[0]) : null;

  // The webhook — not the client redirect — is the source of truth for payment.
  // Poll the order until it settles to PAID or FAILED.
  const { data: order } = useQuery({
    queryKey: ["order", firstId],
    queryFn: () => orderApi.getById(firstId as number),
    enabled: firstId != null,
    refetchInterval: (query) => {
      const status = query.state.data?.paymentStatus;
      return status === "PAID" || status === "FAILED" ? false : 2000;
    },
  });

  const status = order?.paymentStatus;
  const paid = status === "PAID";
  const failed = status === "FAILED";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-lg px-6 py-24 text-center">
        {paid ? (
          <>
            <CheckCircle2Icon className="mx-auto mb-4 h-16 w-16 text-green-500" />
            <h1 className="text-2xl font-bold">
              {orderIds.length > 1 ? "Orders Confirmed!" : "Order Confirmed!"}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {orderIds.length > 1
                ? `Payment received. Your ${orderIds.length} orders (${orderIds
                    .map((id) => `#${id}`)
                    .join(", ")}) are confirmed — each store will prepare them shortly.`
                : `Payment received. Your order${
                    orderIds[0] ? ` #${orderIds[0]}` : ""
                  } is confirmed and the store will prepare it shortly.`}
            </p>
          </>
        ) : failed ? (
          <>
            <XCircleIcon className="mx-auto mb-4 h-16 w-16 text-destructive" />
            <h1 className="text-2xl font-bold">Payment Unsuccessful</h1>
            <p className="mt-2 text-muted-foreground">
              We couldn't confirm your payment, so the order was cancelled and
              any reserved stock released. You can try checking out again.
            </p>
          </>
        ) : (
          <>
            <Loader2Icon className="mx-auto mb-4 h-16 w-16 animate-spin text-primary" />
            <h1 className="text-2xl font-bold">Confirming your payment…</h1>
            <p className="mt-2 text-muted-foreground">
              Hang tight — this only takes a moment. You can safely stay on this
              page.
            </p>
          </>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {failed ? (
            <Button asChild>
              <Link to="/cart">Back to Cart</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/products">Continue Shopping</Link>
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
