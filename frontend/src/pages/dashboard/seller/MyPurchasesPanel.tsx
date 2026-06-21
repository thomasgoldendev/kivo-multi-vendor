import { ShoppingBagIcon } from "lucide-react";
import MyOrdersHistory from "@/components/orders/MyOrdersHistory";

/**
 * The seller's own purchase history inside the dashboard — orders they placed
 * as a customer, kept visually distinct from the store's incoming orders. Backs
 * onto the same current-user orders endpoint via the shared MyOrdersHistory,
 * closing the gap where a customer promoted to seller loses the customer-only
 * account page.
 */
export default function MyPurchasesPanel() {
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-2 mb-1">
        <ShoppingBagIcon
          className="h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <h2 className="font-semibold tracking-tight">My Purchases</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Orders you've placed as a customer — separate from your store's incoming
        orders.
      </p>
      <MyOrdersHistory />
    </div>
  );
}
