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
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CheckCircle2Icon className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-bold">
              {orderIds.length > 1 ? "Orders confirmed" : "Order confirmed"}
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
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <XCircleIcon className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-bold">Payment unsuccessful</h1>
            <p className="mt-2 text-muted-foreground">
              We couldn't confirm your payment, so the order was cancelled and
              any reserved stock released. No charge was made — you can try
              checking out again.
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-muted text-primary">
              <Loader2Icon className="h-9 w-9 animate-spin motion-reduce:animate-none" />
            </div>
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
              <Link to="/cart">Back to cart</Link>
            </Button>
          ) : paid ? (
            <>
              <Button asChild>
                <Link to="/my-account">View my orders</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/products">Continue shopping</Link>
              </Button>
            </>
          ) : (
            <Button asChild>
              <Link to="/products">Continue shopping</Link>
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
