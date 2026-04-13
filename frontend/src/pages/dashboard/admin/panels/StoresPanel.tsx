import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { userApi, type UserEmail } from "@/api/user.api";
import { useAuthStore } from "@/stores/auth.store";
import type { StoreStatus, StoreStatusReason } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { TablePagination } from "@/components/ui/table-pagination";

const STATUSES = ["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"] as const;
const REASONS = [
  "VIOLATION_OF_TERMS",
  "EMAIL_VERIFICATION",
  "LEGAL_DOCUMENTS",
  "PAYMENT_ISSUES",
  "SCAM_SUSPICION",
  "STORE_ACTIVATION",
  "OTHER",
] as const;

const TEMPLATES: StoreTemplate[] = ["DEFAULT", "MINIMAL", "MODERN", "CLASSIC"];

const TEMPLATE_LABELS: Record<StoreTemplate, string> = {
  DEFAULT: "Default (Banner + Sidebar)",
  MINIMAL: "Minimal (Clean & Simple)",
  MODERN: "Modern (Image-Heavy Grid)",
  CLASSIC: "Classic (Traditional)",
};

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
  template: z.enum(["DEFAULT", "MINIMAL", "MODERN", "CLASSIC"]).optional(),
});

type StoreFormValues = z.infer<typeof storeFormSchema>;

const changeStatusSchema = z.object({
  status: z.enum(STATUSES),
  reason: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
});

type ChangeStatusValues = z.infer<typeof changeStatusSchema>;

export default function StoresPanel() {
  const [items, setItems] = useState<StoreSummary[]>([]);
  const [users, setUsers] = useState<UserEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<StoreSummary | null>(null);
  const [historyStore, setHistoryStore] = useState<StoreSummary | null>(null);
  const [statusStore, setStatusStore] = useState<StoreSummary | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const defaultValues: StoreFormValues = {
    name: "",
    description: "",
    userId: "",
    template: "DEFAULT",
  };

  const {
    register,
    control,
    reset,
    handleSubmit: handleFormSubmit,
  } = useForm<StoreFormValues>({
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

  const load = async (pageNum = page) => {
    setLoading(true);
    try {
      const [result, allUsers] = await Promise.all([
        storeApi.getDashboard(pageNum, 10, search || undefined),
        users.length ? Promise.resolve(users) : userApi.getWithEmails(),
      ]);
      setItems(result.data);
      setTotalPages(result.meta.totalPages);
      setUsers(allUsers);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, search]);

  const openCreate = () => {
    setEditItem(null);
    setLogoFile(null);
    setThumbnailFile(null);
    reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: StoreSummary) => {
    setEditItem(item);
    setLogoFile(null);
    setThumbnailFile(null);
    reset({
      name: item.name,
      description: item.description,
      userId: item.userId,
      template: item.template ?? "DEFAULT",
    });
    setDialogOpen(true);
  };

  const submitStore = async (values: StoreFormValues) => {
    if (!values.name.trim() || !values.description.trim()) return;
    if (!editItem && !values.userId) return;

    const data = {
      name: values.name.trim(),
      description: values.description.trim(),
      template: values.template,
    };

    let storeId: number;
    if (editItem) {
      await storeApi.update(editItem.id, { ...data, userId: values.userId });
      storeId = editItem.id;
    } else {
      const created = await storeApi.create({ ...data, userId: values.userId });
      storeId = created.id;
    }

    if (logoFile) {
      await storeApi.uploadLogo(storeId, logoFile);
      setLogoFile(null);
    }

    if (thumbnailFile) {
      await storeApi.uploadThumbnail(storeId, thumbnailFile);
      setThumbnailFile(null);
    }

    setDialogOpen(false);
    reset(defaultValues);
    load(page);
  };

  const handleDelete = async (id: number) => {
    await storeApi.remove(id);
    load(page);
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
    await storeApi.changeStatus(statusStore.id, {
      status: values.status as StoreStatus,
      reason: (values.reason || undefined) as StoreStatusReason | undefined,
      title: values.title.trim(),
      description: values.description?.trim() || undefined,
    });
    setStatusStore(null);
    statusForm.reset();
    load(page);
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
          {isAdmin && <Button onClick={openCreate}>Add Store</Button>}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent>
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
              <form onSubmit={handleFormSubmit(submitStore)}>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Name</Label>
                    <Input {...register("name")} />
                  </div>
                  <div className="space-y-1">
                    <Label>Description</Label>
                    <Input {...register("description")} />
                  </div>
                  <div className="space-y-1">
                    <Label>Store Template</Label>
                    <Controller
                      name="template"
                      control={control}
                      render={({ field }) => (
                        <>
                          <Select
                            value={field.value ?? "DEFAULT"}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {TEMPLATES.map((template) => (
                                <SelectItem key={template} value={template}>
                                  <div className="flex items-center gap-2">
                                    <div className="text-sm">
                                      {TEMPLATE_LABELS[template]}
                                    </div>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {/* Template Preview */}
                          <div className="mt-3 p-4 border rounded-lg bg-card">
                            <p className="text-xs font-semibold mb-3">
                              Preview:
                            </p>
                            {field.value === "DEFAULT" && (
                              <div className="space-y-2 text-xs text-muted-foreground">
                                {/* Full-width Banner */}
                                <div className="h-16 w-full bg-primary/20 rounded border border-primary/40 relative">
                                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-medium">
                                    Banner
                                  </span>
                                </div>
                                {/* Store identity with logo offset */}
                                <div className="flex items-start gap-2 -mt-3 relative z-10">
                                  <div className="h-10 w-10 bg-background rounded-full border-2 border-primary/50 flex items-center justify-center text-[8px]">
                                    Logo
                                  </div>
                                  <div className="pt-3 flex-1 space-y-1">
                                    <div className="h-3 bg-foreground/80 rounded w-1/3"></div>
                                    <div className="h-2 bg-foreground/40 rounded w-2/3"></div>
                                  </div>
                                </div>
                                {/* Sidebar + Products */}
                                <div className="flex gap-2 pt-1">
                                  <div className="w-1/5 h-14 bg-secondary rounded border text-[9px] p-1 font-medium">
                                    Sidebar
                                  </div>
                                  <div className="flex-1 grid grid-cols-3 gap-1">
                                    <div className="h-14 bg-primary/30 rounded border"></div>
                                    <div className="h-14 bg-primary/30 rounded border"></div>
                                    <div className="h-14 bg-primary/30 rounded border"></div>
                                  </div>
                                </div>
                                <p className="text-[10px] mt-2 font-medium">
                                  Full-width Banner + Offset Logo + Sidebar +
                                  Product Grid
                                </p>
                              </div>
                            )}
                            {field.value === "MINIMAL" && (
                              <div className="space-y-2 text-xs text-muted-foreground">
                                <div className="text-center space-y-1.5">
                                  <div className="h-8 w-8 mx-auto bg-primary/40 rounded-full border border-primary"></div>
                                  <div className="h-2.5 w-24 mx-auto bg-foreground/80 rounded"></div>
                                  <div className="h-2 w-32 mx-auto bg-foreground/40 rounded"></div>
                                </div>
                                <div className="flex gap-2">
                                  <div className="w-1/5 h-16 bg-secondary rounded border text-[9px] p-1.5 font-medium">
                                    Sidebar
                                  </div>
                                  <div className="flex-1 grid grid-cols-3 gap-1.5">
                                    <div className="h-16 bg-primary/30 rounded border"></div>
                                    <div className="h-16 bg-primary/30 rounded border"></div>
                                    <div className="h-16 bg-primary/30 rounded border"></div>
                                  </div>
                                </div>
                                <p className="text-[10px] mt-2 font-medium">
                                  Clean Header + Sidebar + Simple Grid
                                </p>
                              </div>
                            )}
                            {field.value === "MODERN" && (
                              <div className="space-y-2 text-xs text-muted-foreground">
                                <div className="h-24 bg-gradient-to-br from-primary/40 to-primary/20 rounded border border-primary/30 flex items-end p-2 gap-2">
                                  <div className="h-7 w-7 bg-background rounded border-2 border-background"></div>
                                  <div className="flex-1 h-3 bg-background/90 rounded"></div>
                                </div>
                                <div className="flex gap-2">
                                  <div className="w-1/5 h-16 bg-secondary rounded border text-[9px] p-1.5 font-medium">
                                    Sidebar
                                  </div>
                                  <div className="flex-1 grid grid-cols-4 gap-1">
                                    <div className="h-16 bg-primary/30 rounded border"></div>
                                    <div className="h-16 bg-primary/30 rounded border"></div>
                                    <div className="h-16 bg-primary/30 rounded border"></div>
                                    <div className="h-16 bg-primary/30 rounded border"></div>
                                  </div>
                                </div>
                                <p className="text-[10px] mt-2 font-medium">
                                  Large Hero Banner + Sidebar + Dense Grid
                                </p>
                              </div>
                            )}
                            {field.value === "CLASSIC" && (
                              <div className="space-y-2 text-xs text-muted-foreground">
                                <div className="flex items-center gap-2 p-2 bg-secondary/80 rounded border">
                                  <div className="h-8 w-8 bg-primary/40 rounded border border-primary"></div>
                                  <div className="h-3 flex-1 bg-foreground/70 rounded"></div>
                                </div>
                                <div className="h-2 bg-foreground/30 rounded w-1/2"></div>
                                <div className="flex gap-2">
                                  <div className="w-1/4 h-20 bg-secondary rounded border-2 p-1.5 text-[9px] font-medium">
                                    Sidebar
                                  </div>
                                  <div className="flex-1 grid grid-cols-3 gap-1.5">
                                    <div className="h-20 bg-primary/30 rounded border-2 border-primary/50"></div>
                                    <div className="h-20 bg-primary/30 rounded border-2 border-primary/50"></div>
                                    <div className="h-20 bg-primary/30 rounded border-2 border-primary/50"></div>
                                  </div>
                                </div>
                                <p className="text-[10px] mt-2 font-medium">
                                  Traditional Header + Breadcrumb + Sidebar +
                                  Bordered Grid
                                </p>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    />
                    <p className="text-xs text-muted-foreground">
                      Choose how your store page will look to customers
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label>Logo (optional)</Label>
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
                    <Label>Thumbnail / Banner (optional)</Label>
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
                    <div className="space-y-1">
                      <Label>Owner</Label>
                      <Controller
                        control={control}
                        name="userId"
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select a user" />
                            </SelectTrigger>
                            <SelectContent>
                              {users.map((u) => (
                                <SelectItem key={u.id} value={u.id}>
                                  {u.name} ({u.email})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                  )}
                </div>
                <DialogFooter className="mt-4">
                  <Button type="submit">{editItem ? "Save" : "Create"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Status — {statusStore?.name}</DialogTitle>
            <DialogDescription>
              Update the store status. This will update the store and create a
              log entry.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={statusForm.handleSubmit(submitChangeStatus)}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label>New Status</Label>
              <Controller
                control={statusForm.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1">
              <Label>Reason (optional)</Label>
              <Controller
                control={statusForm.control}
                name="reason"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select reason" />
                    </SelectTrigger>
                    <SelectContent>
                      {REASONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1">
              <Label>Title</Label>
              <Input
                {...statusForm.register("title")}
                placeholder="e.g. Store approved"
              />
            </div>
            <div className="space-y-1">
              <Label>Description (optional)</Label>
              <Input {...statusForm.register("description")} />
            </div>
            <DialogFooter>
              <Button type="submit">Change Status</Button>
            </DialogFooter>
          </form>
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
              <TableHead>Owner</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>
                  <img
                    src={
                      item.logoUrl ? item.logoUrl : "/uploads/stores/no_img.jpg"
                    }
                    alt={item.name}
                    className="h-10 w-10 rounded object-cover"
                  />
                </TableCell>
                <TableCell>
                  <img
                    src={
                      item.thumbnailUrl
                        ? item.thumbnailUrl
                        : "/uploads/stores/no_img.jpg"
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
                <TableCell className="text-xs text-muted-foreground">
                  {users.find((u) => u.id === item.userId)?.name ?? "Unknown"} (
                  {users.find((u) => u.id === item.userId)?.email ?? "Unknown"})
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
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(item)}
                  >
                    Edit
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
                          <AlertDialogTitle>Delete store?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete &ldquo;{item.name}
                            &rdquo; along with all its products, orders, and
                            status logs. This action cannot be undone.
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
