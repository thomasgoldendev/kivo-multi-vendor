import { useState } from "react";
import { useMyOrders } from "@/hooks/useMyOrders";
import { TablePagination } from "@/components/ui/table-pagination";
import { ORDER_STATUS_BADGE } from "@/lib/status-badge";
import { StatusBadge } from "@/components/StatusBadge";

/**
 * The authenticated user's own purchase history (paginated). Reused by the
 * customer account page's Orders tab and the seller dashboard's "My Purchases"
 * view — both back onto the same current-user orders endpoint, so a user keeps
 * their personal purchase history regardless of role.
 */
export default function MyOrdersHistory() {
  const [page, setPage] = useState(1);
  const { data: ordersResult, isLoading } = useMyOrders(page);

  if (isLoading) {
    return (
      <div className="rounded-lg border p-6 text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!ordersResult || ordersResult.data.length === 0) {
    return (
      <div className="rounded-lg border p-6 text-sm text-muted-foreground">
        You haven't placed any orders yet.
      </div>
    );
  }

  return (
    <div className="rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">
              Order
            </th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">
              Store
            </th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">
              Date
            </th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">
              Total
            </th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {ordersResult.data.map((order) => (
            <tr key={order.id} className="hover:bg-muted/30 transition-colors">
              <td className="px-4 py-3 font-mono text-xs">#{order.id}</td>
              <td className="px-4 py-3 text-muted-foreground">
                {order.store?.name ?? "—"}
              </td>
              <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                {new Date(order.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </td>
              <td className="px-4 py-3 font-medium whitespace-nowrap tabular-nums">
                {Number(order.totalAmount).toFixed(2)} TND
              </td>
              <td className="px-4 py-3">
                <StatusBadge spec={ORDER_STATUS_BADGE[order.status]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {ordersResult.meta.totalPages > 1 && (
        <div className="px-4 py-3 border-t bg-muted/20">
          <TablePagination
            page={page}
            totalPages={ordersResult.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
