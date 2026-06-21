import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { orderApi } from "@/api/order.api";
import { useAuthStore } from "@/stores/auth.store";
import type { Order, OrderStatus } from "@/types";
import { ORDER_STATUSES } from "@/constants/enums";
import { useAdminOrders, adminKeys } from "@/hooks/useAdminDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TablePagination } from "@/components/ui/table-pagination";

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────

const statusVariant: Record<
  OrderStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "outline",
  CONFIRMED: "secondary",
  PROCESSING: "secondary",
  SHIPPED: "default",
  DELIVERED: "default",
  CANCELLED: "destructive",
  REFUNDED: "destructive",
};

// ─────────────────────────────────────────────────────────────
// SCHEMA
// ─────────────────────────────────────────────────────────────

const updateStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

type UpdateStatusValues = z.infer<typeof updateStatusSchema>;

// ─────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────

export default function OrdersPanel() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading: loading } = useAdminOrders(page, search);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  // Dialog state
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [statusOrder, setStatusOrder] = useState<Order | null>(null);

  const statusForm = useForm<UpdateStatusValues>({
    resolver: zodResolver(updateStatusSchema),
    defaultValues: { status: "PENDING" },
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: adminKeys.orders(page, search) });

  // ── Handlers ────────────────────────────────────────────────
  const openDetail = (order: Order) => setDetailOrder(order);

  const openUpdateStatus = (order: Order) => {
    setStatusOrder(order);
    statusForm.reset({ status: order.status });
  };

  const submitStatus = async (values: UpdateStatusValues) => {
    if (!statusOrder) return;
    try {
      await orderApi.updateStatus(statusOrder.id, values.status);
      setStatusOrder(null);
      statusForm.reset();
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update status");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await orderApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete order");
    }
  };

  // ── Render ──────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Orders</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Track orders across stores and update their fulfillment status.
          </p>
        </div>
        <Input
          aria-label="Search orders"
          placeholder="Search orders..."
          className="w-60"
          onChange={(e) => debouncedSearch(e.target.value)}
        />
      </div>

      {/* ── Order Detail / Items Dialog ── */}
      <Dialog
        open={Boolean(detailOrder)}
        onOpenChange={(open) => {
          if (!open) setDetailOrder(null);
        }}
      >
        <DialogContent className="max-w-2xl flex max-h-[90vh] flex-col">
          <DialogHeader>
            <DialogTitle>Order #{detailOrder?.id}</DialogTitle>
            <DialogDescription>
              Placed by{" "}
              <span className="font-medium">
                {detailOrder?.user?.name ?? detailOrder?.userId}
              </span>{" "}
              from{" "}
              <span className="font-medium">
                {detailOrder?.store?.name ?? `Store #${detailOrder?.storeId}`}
              </span>
            </DialogDescription>
          </DialogHeader>

          {detailOrder && (
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {/* Shipping info */}
              <div className="rounded-md border p-3 text-sm space-y-1">
                <p className="font-medium text-muted-foreground uppercase text-xs tracking-wide mb-2">
                  Shipping Address
                </p>
                <p>{detailOrder.streetAddress}</p>
                <p>
                  {detailOrder.city}, {detailOrder.state} {detailOrder.zipCode}
                </p>
                <p>{detailOrder.country}</p>
                {detailOrder.notes && (
                  <p className="mt-1 text-muted-foreground">
                    Notes: {detailOrder.notes}
                  </p>
                )}
              </div>

              {/* Order Items */}
              <div>
                <p className="font-medium text-muted-foreground uppercase text-xs tracking-wide mb-2">
                  Items
                </p>
                {detailOrder.orderItems && detailOrder.orderItems.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item ID</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Store</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Unit Price</TableHead>
                        <TableHead className="text-right">Subtotal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detailOrder.orderItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="text-muted-foreground">
                            #{item.id}
                          </TableCell>
                          <TableCell>
                            {item.product?.name ?? `Product #${item.productId}`}
                          </TableCell>
                          <TableCell>
                            {detailOrder?.store?.name ?? "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.unitPrice.toFixed(2)} TND
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {item.subtotal.toFixed(2)} TND
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground">No items</p>
                )}
              </div>

              {/* Total */}
              <div className="flex items-center justify-between border-t pt-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Status:</span>
                  <Badge variant={statusVariant[detailOrder.status]}>
                    {detailOrder.status}
                  </Badge>
                </div>
                <p className="font-semibold text-lg">
                  Total: {detailOrder.totalAmount.toFixed(2)} TND
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Update Status Dialog ── */}
      <Dialog
        open={Boolean(statusOrder)}
        onOpenChange={(open) => {
          if (!open) setStatusOrder(null);
        }}
      >
        <DialogContent className="flex max-h-[90vh] flex-col">
          <DialogHeader>
            <DialogTitle>Update Order Status</DialogTitle>
            <DialogDescription>
              Order #{statusOrder?.id} — currently{" "}
              <span className="font-medium">{statusOrder?.status}</span>
            </DialogDescription>
          </DialogHeader>
          <Form {...statusForm}>
            <form
              onSubmit={statusForm.handleSubmit(submitStatus)}
              className="flex min-h-0 flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                <FormField
                  control={statusForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Status</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ORDER_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter className="border-t pt-4">
                <Button
                  type="submit"
                  disabled={statusForm.formState.isSubmitting}
                >
                  {statusForm.formState.isSubmitting ? "Saving..." : "Update"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* ── Table ── */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Store</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-medium">#{order.id}</TableCell>
                <TableCell>
                  <div className="text-sm">
                    <p>{order.user?.name ?? order.userId}</p>
                    {order.user?.email && (
                      <p className="text-xs text-muted-foreground">
                        {order.user.email}
                      </p>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {order.store?.name ?? `#${order.storeId}`}
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant[order.status]}>
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-medium">
                  {order.totalAmount.toFixed(2)} TND
                </TableCell>
                <TableCell>
                  <button
                    type="button"
                    className="text-sm underline-offset-4 hover:underline text-muted-foreground"
                    onClick={() => openDetail(order)}
                  >
                    {order.orderItems?.length ?? 0} item
                    {(order.orderItems?.length ?? 0) !== 1 ? "s" : ""}
                  </button>
                </TableCell>
                <TableCell>
                  {new Date(order.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openDetail(order)}
                  >
                    View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openUpdateStatus(order)}
                  >
                    Status
                  </Button>
                  {isAdmin && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete order?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete Order #{order.id} and
                            all its items. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(order.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="h-28 text-center">
                  <p className="font-medium">No orders yet</p>
                  <p className="text-sm text-muted-foreground">
                    {search
                      ? "No orders match your search."
                      : "Orders will appear here once customers check out."}
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}

      <TablePagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
