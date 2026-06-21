import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { useAuthStore } from "@/stores/auth.store";
import type { StoreStatus, StoreStatusReason } from "@/types";
import { placeholderStore } from "@/constants/placeholders";
import { STORE_STATUSES, STORE_STATUS_REASONS } from "@/constants/enums";
import {
  useAdminStores,
  useAdminUserEmails,
  adminKeys,
} from "@/hooks/useAdminDashboard";
import { useIsPremium } from "@/hooks/useIsPremium";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TablePagination } from "@/components/ui/table-pagination";

const statusVariant: Record<
  StoreStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  ACTIVE: "default",
  PENDING: "outline",
  SUSPENDED: "secondary",
  REJECTED: "destructive",
};

const storeFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  userId: z.string(),
});

type StoreFormValues = z.infer<typeof storeFormSchema>;

const changeStatusSchema = z.object({
  status: z.enum(STORE_STATUSES),
  reason: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
});

type ChangeStatusValues = z.infer<typeof changeStatusSchema>;

function ReviewBadge({
  aiReviewed,
  adminReviewed,
  aiReviewNote,
  currentStatus,
}: {
  aiReviewed: boolean;
  adminReviewed: boolean;
  aiReviewNote?: string | null;
  currentStatus?: string;
}) {
  if (adminReviewed) {
    const isApproved = currentStatus === 'ACTIVE';
    return (
      <span
        title={aiReviewNote ?? undefined}
        className={`inline-flex items-center gap-1 text-xs font-medium rounded px-1.5 py-0.5 cursor-help border ${
          isApproved
            ? 'text-green-700 bg-green-50 border-green-200 dark:text-green-300 dark:bg-green-950/40 dark:border-green-900'
            : 'text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/40 dark:border-red-900'
        }`}
      >
        {isApproved ? '✓ Admin Approved' : '⚠ Admin Flagged'}
      </span>
    );
  }
  if (aiReviewed) {
    const isApproved = currentStatus === 'ACTIVE';
    return (
      <span
        title={aiReviewNote ?? undefined}
        className={`inline-flex items-center gap-1 text-xs font-medium rounded px-1.5 py-0.5 cursor-help border ${
          isApproved
            ? 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/40 dark:border-blue-900'
            : 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-900'
        }`}
      >
        {isApproved ? '✓ AI Approved' : '⚠ AI Flagged'}
      </span>
    );
  }
  return <span className="text-muted-foreground text-xs">—</span>;
}

export default function StoresPanel() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";
  const { isPremium: isPremiumUser } = useIsPremium();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<StoreSummary | null>(null);
  const [historyStore, setHistoryStore] = useState<StoreSummary | null>(null);
  const [statusStore, setStatusStore] = useState<StoreSummary | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const { data, isLoading: loading } = useAdminStores(page, search);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const { data: usersData } = useAdminUserEmails();
  const users = usersData ?? [];

  const defaultValues: StoreFormValues = {
    name: "",
    description: "",
    userId: "",
  };

  const form = useForm<StoreFormValues>({
    resolver: zodResolver(storeFormSchema),
    defaultValues,
  });

  const statusForm = useForm<ChangeStatusValues>({
    resolver: zodResolver(changeStatusSchema),
    defaultValues: {
      status: "PENDING",
      reason: "",
      title: "",
      description: "",
    },
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: adminKeys.stores(page, search) });

  const openCreate = () => {
    setEditItem(null);
    setLogoFile(null);
    setThumbnailFile(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: StoreSummary) => {
    setEditItem(item);
    setLogoFile(null);
    setThumbnailFile(null);
    form.reset({
      name: item.name,
      description: item.description,
      userId: item.userId,
    });
    setDialogOpen(true);
  };

  const submitStore = async (values: StoreFormValues) => {
    if (!values.name.trim() || !values.description.trim()) return;
    const resolvedUserId = values.userId || user?.id || "";
    if (!editItem && !resolvedUserId) return;

    try {
      const data = {
        name: values.name.trim(),
        description: values.description.trim(),
      };

      let storeId: number;
      if (editItem) {
        await storeApi.update(editItem.id, { ...data, userId: resolvedUserId });
        storeId = editItem.id;
      } else {
        const created = await storeApi.create({
          ...data,
          userId: resolvedUserId,
        });
        storeId = created.id;
      }

      const hasImages = Boolean(logoFile || thumbnailFile);

      if (logoFile) {
        await storeApi.uploadLogo(storeId, logoFile);
        setLogoFile(null);
      }

      if (thumbnailFile) {
        await storeApi.uploadThumbnail(storeId, thumbnailFile);
        setThumbnailFile(null);
      }

      // For new stores, kick off AI verification only after the logo/thumbnail
      // are uploaded — the screening needs the image files to exist on disk.
      if (!editItem && hasImages) {
        await storeApi.submitForVerification(storeId);
      }

      setDialogOpen(false);
      form.reset(defaultValues);
      invalidate();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to save store";
      form.setError("root", { message: msg });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await storeApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete store");
    }
  };

  const openChangeStatus = (item: StoreSummary) => {
    setStatusStore(item);
    statusForm.reset({
      status: item.currentStatus,
      reason: "",
      title: "",
      description: "",
    });
  };

  const submitChangeStatus = async (values: ChangeStatusValues) => {
    if (!statusStore) return;
    try {
      await storeApi.changeStatus(statusStore.id, {
        status: values.status as StoreStatus,
        reason: (values.reason || undefined) as StoreStatusReason | undefined,
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
      });
      setStatusStore(null);
      statusForm.reset();
      invalidate();
    } catch (e) {
      const msg = getApiError(e) ?? "Failed to change status";
      statusForm.setError("root", { message: msg });
    }
  };

  const getSortedLogs = (store: StoreSummary) => {
    return [...(store.statusLogs ?? [])].sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Stores</h2>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search stores..."
            className="w-60"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
          {!isAdmin && <Button onClick={openCreate}>Add Store</Button>}
          {!isAdmin && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogContent className="flex max-h-[90vh] flex-col">
                <DialogHeader>
                  <DialogTitle>
                    {editItem ? "Edit Store" : "New Store"}
                  </DialogTitle>
                  <DialogDescription>
                    {editItem
                      ? "Update the store details."
                      : "Fill in the store details."}
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(submitStore)}
                    className="flex min-h-0 flex-col overflow-hidden"
                  >
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="space-y-1">
                        <label
                          htmlFor="store-logo"
                          className="text-sm font-medium"
                        >
                          Logo (optional)
                        </label>
                        {editItem?.logoUrl && !logoFile && (
                          <img
                            src={editItem.logoUrl}
                            alt="Current logo"
                            className="mb-2 h-16 w-16 rounded object-cover border"
                          />
                        )}
                        {logoFile && (
                          <div className="mb-2 flex items-center gap-2">
                            <img
                              src={URL.createObjectURL(logoFile)}
                              alt="New logo preview"
                              className="h-16 w-16 rounded object-cover border"
                            />
                            <button
                              type="button"
                              onClick={() => setLogoFile(null)}
                              className="text-sm text-destructive underline"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                        <Input
                          id="store-logo"
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setLogoFile(file);
                            e.target.value = "";
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="store-thumbnail"
                          className="text-sm font-medium"
                        >
                          Thumbnail / Banner (optional)
                        </label>
                        {editItem?.thumbnailUrl && !thumbnailFile && (
                          <img
                            src={editItem.thumbnailUrl}
                            alt="Current thumbnail"
                            className="mb-2 h-16 w-32 rounded object-cover border"
                          />
                        )}
                        {thumbnailFile && (
                          <div className="mb-2 flex items-center gap-2">
                            <img
                              src={URL.createObjectURL(thumbnailFile)}
                              alt="New thumbnail preview"
                              className="h-16 w-32 rounded object-cover border"
                            />
                            <button
                              type="button"
                              onClick={() => setThumbnailFile(null)}
                              className="text-sm text-destructive underline"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                        <Input
                          id="store-thumbnail"
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setThumbnailFile(file);
                            e.target.value = "";
                          }}
                        />
                      </div>
                      {isAdmin && (
                        <FormField
                          control={form.control}
                          name="userId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Owner</FormLabel>
                              <Select
                                value={field.value}
                                onValueChange={field.onChange}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a user" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {users.map((u) => (
                                    <SelectItem key={u.id} value={u.id}>
                                      {u.name} ({u.email})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                    {form.formState.errors.root && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.root.message}
                      </p>
                    )}
                    <DialogFooter className="border-t pt-4">
                      <Button type="submit">
                        {editItem ? "Save" : "Create"}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <Dialog
        open={Boolean(historyStore)}
        onOpenChange={(open) => {
          if (!open) {
            setHistoryStore(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {historyStore
                ? `${historyStore.name} Status History`
                : "Store Status History"}
            </DialogTitle>
            <DialogDescription>
              Full history of status log entries for the selected store.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-112 space-y-3 overflow-y-auto pr-1">
            {historyStore && getSortedLogs(historyStore).length > 0 ? (
              getSortedLogs(historyStore).map((log) => (
                <div key={log.id} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-medium">{log.title}</p>
                      {log.description && (
                        <p className="text-sm text-muted-foreground">
                          {log.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Badge variant={statusVariant[log.status]}>
                        {log.status}
                      </Badge>
                      <Badge variant={log.isResolved ? "default" : "secondary"}>
                        {log.isResolved ? "Resolved" : "Open"}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      Created: {new Date(log.createdAt).toLocaleString()}
                    </span>
                    {log.reason && (
                      <span>Reason: {log.reason.replace(/_/g, " ")}</span>
                    )}
                    {log.resolvedAt && (
                      <span>
                        Resolved: {new Date(log.resolvedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No status log history for this store yet.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Change Status Dialog */}
      <Dialog
        open={Boolean(statusStore)}
        onOpenChange={(open) => {
          if (!open) setStatusStore(null);
        }}
      >
        <DialogContent className="flex max-h-[90vh] flex-col">
          <DialogHeader>
            <DialogTitle>Change Status — {statusStore?.name}</DialogTitle>
            <DialogDescription>
              Update the store status. This will update the store and create a
              log entry.
            </DialogDescription>
          </DialogHeader>
          <Form {...statusForm}>
            <form
              onSubmit={statusForm.handleSubmit(submitChangeStatus)}
              className="flex min-h-0 flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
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
                          {STORE_STATUSES.map((s) => (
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
                <FormField
                  control={statusForm.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason (optional)</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select reason" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {STORE_STATUS_REASONS.map((r) => (
                            <SelectItem key={r} value={r}>
                              {r.replace(/_/g, " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={statusForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Store approved" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={statusForm.control}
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
              </div>
              {statusForm.formState.errors.root && (
                <p className="text-sm text-destructive">
                  {statusForm.formState.errors.root.message}
                </p>
              )}
              <DialogFooter className="border-t pt-4">
                <Button type="submit">Change Status</Button>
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
              <TableHead>Logo</TableHead>
              <TableHead>Thumbnail</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Review</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TooltipProvider key={item.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <TableRow>
                      <TableCell>{item.id}</TableCell>
                      <TableCell>
                        <img
                          src={item.logoUrl ? item.logoUrl : placeholderStore}
                          alt={item.name}
                          className="h-10 w-10 rounded object-cover"
                        />
                      </TableCell>
                      <TableCell>
                        <img
                          src={
                            item.thumbnailUrl
                              ? item.thumbnailUrl
                              : placeholderStore
                          }
                          alt={`${item.name} thumbnail`}
                          className="h-10 w-20 rounded object-cover"
                        />
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          className="text-left font-medium underline-offset-4 hover:underline"
                          onClick={() => setHistoryStore(item)}
                        >
                          {item.name}
                        </button>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[item.currentStatus]}>
                          {item.currentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <ReviewBadge
                          aiReviewed={item.aiReviewed}
                          adminReviewed={item.adminReviewed}
                          aiReviewNote={item.aiReviewNote}
                          currentStatus={item.currentStatus}
                        />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {users.find((u) => u.id === item.userId)?.name ??
                          "Unknown"}{" "}
                        (
                        {users.find((u) => u.id === item.userId)?.email ??
                          "Unknown"}
                        )
                      </TableCell>
                      <TableCell>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {isAdmin && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openChangeStatus(item)}
                          >
                            Status
                          </Button>
                        )}
                        {!isAdmin && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(item)}
                          >
                            Edit
                          </Button>
                        )}
                        {!isAdmin && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm">
                                Delete
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Delete store?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete &ldquo;
                                  {item.name}
                                  &rdquo; and all its products. This action
                                  cannot be undone.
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
                        )}
                        {isAdmin && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm">
                                Delete
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Delete store?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete &ldquo;
                                  {item.name}
                                  &rdquo; along with all its products, orders,
                                  and status logs. This action cannot be undone.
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
                        )}
                      </TableCell>
                    </TableRow>
                  </TooltipTrigger>
                  {!isAdmin && !isPremiumUser && (
                    <TooltipContent side="top" className="max-w-56 text-xs">
                      <p className="font-semibold mb-0.5">
                        Free account limits
                      </p>
                      <p>
                        Upgrade to premium to unlock all store templates and
                        remove the product limit per store.
                      </p>
                    </TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center text-muted-foreground"
                >
                  No stores yet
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
