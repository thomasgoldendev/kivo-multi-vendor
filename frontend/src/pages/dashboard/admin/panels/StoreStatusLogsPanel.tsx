import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { storeStatusLogApi } from "@/api";
import { useAuthStore } from "@/stores/auth.store";
import type { StoreStatusLog } from "@/types";
import {
  useAdminStoreStatusLogs,
  useAdminStoreNames,
  adminKeys,
} from "@/hooks/useAdminDashboard";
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
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { STORE_STATUS_BADGE } from "@/lib/status-badge";
import { Checkbox } from "@/components/ui/checkbox";
import { TablePagination } from "@/components/ui/table-pagination";

// ─────────────────────────────────────────────────────────────
// ZOD SCHEMA
// ─────────────────────────────────────────────────────────────
const treatLogSchema = z.object({
  description: z.string().optional(),
  isResolved: z.boolean(),
});

type TreatLogFormValues = z.infer<typeof treatLogSchema>;

// ─────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────
export default function StoreStatusLogsPanel() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<StoreStatusLog | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading: loading } = useAdminStoreStatusLogs(page, search);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const { data: storeNamesData } = useAdminStoreNames();
  const stores = storeNamesData ?? [];

  const form = useForm<TreatLogFormValues>({
    resolver: zodResolver(treatLogSchema),
    defaultValues: { description: "", isResolved: false },
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: adminKeys.storeStatusLogs(page, search),
    });

  const openTreat = (item: StoreStatusLog) => {
    setEditItem(item);
    form.reset({
      description: item.description ?? "",
      isResolved: item.isResolved,
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: TreatLogFormValues) => {
    if (!editItem) return;
    try {
      await storeStatusLogApi.update(editItem.id, {
        description: values.description?.trim() || undefined,
        isResolved: values.isResolved,
      });
      setDialogOpen(false);
      form.reset();
      invalidate();
    } catch (e) {
      console.error("Status log update failed:", e);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await storeStatusLogApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete status log");
    }
  };

  const getStoreName = (id: number) =>
    stores.find((s) => s.id === id)?.name ?? `#${id}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">Store Status Logs</h2>
          <p className="text-sm text-muted-foreground">
            Track and resolve status changes raised against stores.
          </p>
        </div>
        <Input
          placeholder="Search logs..."
          className="w-60"
          onChange={(e) => debouncedSearch(e.target.value)}
        />
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="flex max-h-[90vh] flex-col">
            <DialogHeader>
              <DialogTitle>Treat Status Log</DialogTitle>
              <DialogDescription>
                Update the description or mark this log as resolved.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex min-h-0 flex-col overflow-hidden"
              >
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {editItem && (
                    <div className="rounded-md border p-3 space-y-1 text-sm">
                      <p>
                        <span className="font-medium">Store:</span>{" "}
                        {getStoreName(editItem.storeId)}
                      </p>
                      <p>
                        <span className="font-medium">Title:</span>{" "}
                        {editItem.title}
                      </p>
                      <p>
                        <span className="font-medium">Status:</span>{" "}
                        {editItem.status}
                      </p>
                      {editItem.reason && (
                        <p>
                          <span className="font-medium">Reason:</span>{" "}
                          {editItem.reason.replace(/_/g, " ")}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Description */}
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (optional)</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* isResolved */}
                  <FormField
                    control={form.control}
                    name="isResolved"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-2 rounded-md border p-3">
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(checked) =>
                              field.onChange(Boolean(checked))
                            }
                          />
                          <FormLabel className="cursor-pointer">
                            Resolved
                          </FormLabel>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter className="border-t pt-4">
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? "Saving..." : "Save"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Store</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Resolved</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">
                {isAdmin && "Actions"}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{getStoreName(item.storeId)}</TableCell>
                <TableCell>{item.title}</TableCell>
                <TableCell>
                  <StatusBadge spec={STORE_STATUS_BADGE[item.status]} />
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">
                    {item.reason?.replace(/_/g, " ")}
                  </Badge>
                </TableCell>
                <TableCell>
                  {item.isResolved ? (
                    <Badge variant="default">Resolved</Badge>
                  ) : (
                    <Badge variant="secondary">Open</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {new Date(item.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  {isAdmin && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openTreat(item)}
                      >
                        Treat
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete log?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete this status log
                              entry. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(item.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center text-muted-foreground"
                >
                  No status logs yet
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
