import { useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { useAuthStore } from "@/stores/auth.store";
import type { StoreStatus, StoreStatusReason, StoreTemplate } from "@/types";
import { placeholderStore } from "@/constants/placeholders";
import {
  STORE_STATUSES,
  STORE_STATUS_REASONS,
  STORE_TEMPLATES,
  PREMIUM_TEMPLATES,
} from "@/constants/enums";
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
import { Lock } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TablePagination } from "@/components/ui/table-pagination";

const TEMPLATE_LABELS: Record<StoreTemplate, string> = {
  DEFAULT: "Professional (Banner + Sidebar)",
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
  template: z.enum(STORE_TEMPLATES).optional(),
});

type StoreFormValues = z.infer<typeof storeFormSchema>;

const changeStatusSchema = z.object({
  status: z.enum(STORE_STATUSES),
  reason: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
});

type ChangeStatusValues = z.infer<typeof changeStatusSchema>;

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
    template: "CLASSIC",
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
      template: item.template ?? "CLASSIC",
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
        template: values.template,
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

      if (logoFile) {
        await storeApi.uploadLogo(storeId, logoFile);
        setLogoFile(null);
      }

      if (thumbnailFile) {
        await storeApi.uploadThumbnail(storeId, thumbnailFile);
        setThumbnailFile(null);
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
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to delete store");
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
    } catch (e: any) {
      const msg = e?.response?.data?.message ?? "Failed to change status";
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
                      <FormField
                        control={form.control}
                        name="template"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Store Template</FormLabel>
                            <Select
                              value={field.value ?? "CLASSIC"}
                              onValueChange={field.onChange}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {STORE_TEMPLATES.map((template) => {
                                  const isPremiumTemplate =
                                    PREMIUM_TEMPLATES.includes(template);
                                  const isLocked =
                                    isPremiumTemplate &&
                                    !isAdmin &&
                                    !isPremiumUser;
                                  return (
                                    <SelectItem
                                      key={template}
                                      value={template}
                                      disabled={isLocked}
                                    >
                                      <div className="flex items-center gap-2">
                                        <div className="text-sm">
                                          {TEMPLATE_LABELS[template]}
                                        </div>
                                        {isPremiumTemplate && (
                                          <span
                                            className={`flex items-center gap-0.5 text-[10px] font-medium ${isLocked ? "text-muted-foreground" : "text-amber-500"}`}
                                          >
                                            <Lock className="h-2.5 w-2.5" />
                                            Premium
                                          </span>
                                        )}
                                      </div>
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                            {/* Template Preview */}
                            <div className="mt-3 p-4 border rounded-lg bg-card">
                              <p className="text-xs font-semibold mb-3">
                                Preview:
                              </p>
                              {field.value === "DEFAULT" && (
                                <div className="space-y-2 text-xs text-muted-foreground">
                                  {/* Banner */}
                                  <div className="h-14 w-full bg-primary/20 rounded border border-primary/40 relative">
                                    <span className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold tracking-wide uppercase">
                                      Banner
                                    </span>
                                  </div>
                                  {/* Offset logo + title + description */}
                                  <div className="flex items-start gap-2 -mt-4 relative z-10 px-1">
                                    <div className="h-10 w-10 bg-background rounded-full border-2 border-primary/50 flex items-center justify-center text-[8px] font-semibold shrink-0">
                                      Logo
                                    </div>
                                    <div className="pt-4 flex-1 space-y-1">
                                      <div className="h-2.5 bg-foreground/80 rounded w-1/3 relative">
                                        <span className="absolute -top-3 left-0 text-[8px] text-muted-foreground">
                                          Title
                                        </span>
                                      </div>
                                      <div className="h-1.5 bg-foreground/40 rounded w-2/3 relative">
                                        <span className="absolute -bottom-3 left-0 text-[8px] text-muted-foreground">
                                          Description
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  {/* Sidebar + product grid */}
                                  <div className="flex gap-2 pt-3">
                                    <div className="w-1/5 h-16 bg-secondary rounded border text-[9px] p-1 font-semibold flex items-center justify-center">
                                      Sidebar
                                    </div>
                                    <div className="flex-1 grid grid-cols-3 gap-1">
                                      {["Product", "Product", "Product"].map(
                                        (label, i) => (
                                          <div
                                            key={i}
                                            className="h-16 bg-primary/30 rounded border flex items-center justify-center text-[8px] font-medium"
                                          >
                                            {label}
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                  <p className="text-[10px] mt-1 font-medium text-foreground/70">
                                    Full-width Banner · Offset Logo · Title ·
                                    Description · Sidebar · Product Grid
                                  </p>
                                </div>
                              )}
                              {field.value === "MINIMAL" && (
                                <div className="space-y-2 text-xs text-muted-foreground">
                                  {/* Centered logo + title + description */}
                                  <div className="text-center space-y-1">
                                    <div className="h-8 w-8 mx-auto bg-primary/40 rounded-full border border-primary flex items-center justify-center text-[8px] font-semibold">
                                      Logo
                                    </div>
                                    <div className="h-2.5 w-24 mx-auto bg-foreground/80 rounded relative">
                                      <span className="absolute -right-8 top-0 text-[8px] text-muted-foreground">
                                        Title
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-36 mx-auto bg-foreground/40 rounded relative">
                                      <span className="absolute -right-14 top-0 text-[8px] text-muted-foreground">
                                        Description
                                      </span>
                                    </div>
                                  </div>
                                  {/* Sidebar + product grid */}
                                  <div className="flex gap-2 mt-1">
                                    <div className="w-1/5 h-16 bg-secondary rounded border text-[9px] p-1.5 font-semibold flex items-center justify-center">
                                      Sidebar
                                    </div>
                                    <div className="flex-1 grid grid-cols-3 gap-1.5">
                                      {["Product", "Product", "Product"].map(
                                        (label, i) => (
                                          <div
                                            key={i}
                                            className="h-16 bg-primary/30 rounded border flex items-center justify-center text-[8px] font-medium"
                                          >
                                            {label}
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                  <p className="text-[10px] mt-1 font-medium text-foreground/70">
                                    Centered Logo · Title · Description ·
                                    Sidebar · Clean Grid
                                  </p>
                                </div>
                              )}
                              {field.value === "MODERN" && (
                                <div className="space-y-2 text-xs text-muted-foreground">
                                  {/* Hero banner with floating logo + title */}
                                  <div className="h-20 bg-linear-to-br from-primary/40 to-primary/20 rounded border border-primary/30 relative p-2 flex items-end gap-2">
                                    <span className="absolute top-2 left-0 right-0 text-center text-[8px] font-semibold uppercase tracking-wide">
                                      Hero Banner
                                    </span>
                                    <div className="h-7 w-7 bg-background rounded border-2 border-background flex items-center justify-center text-[7px] font-semibold shrink-0">
                                      Logo
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <div className="h-2 bg-background/90 rounded relative">
                                        <span className="absolute -top-3 left-0 text-[8px] text-muted-foreground">
                                          Title
                                        </span>
                                      </div>
                                      <div className="h-1.5 bg-background/60 rounded relative">
                                        <span className="absolute -bottom-3 left-0 text-[8px] text-muted-foreground">
                                          Description
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  {/* Sidebar + dense product grid */}
                                  <div className="flex gap-2 pt-2">
                                    <div className="w-1/5 h-16 bg-secondary rounded border text-[9px] p-1.5 font-semibold flex items-center justify-center">
                                      Sidebar
                                    </div>
                                    <div className="flex-1 grid grid-cols-4 gap-1">
                                      {["Prod.", "Prod.", "Prod.", "Prod."].map(
                                        (label, i) => (
                                          <div
                                            key={i}
                                            className="h-16 bg-primary/30 rounded border flex items-center justify-center text-[8px] font-medium"
                                          >
                                            {label}
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                  <p className="text-[10px] mt-1 font-medium text-foreground/70">
                                    Hero Banner · Floating Logo · Title ·
                                    Description · Sidebar · Dense Grid
                                  </p>
                                </div>
                              )}
                              {field.value === "CLASSIC" && (
                                <div className="space-y-2 text-xs text-muted-foreground">
                                  {/* Traditional header */}
                                  <div className="flex items-center gap-2 p-2 bg-secondary/80 rounded border">
                                    <div className="h-8 w-8 bg-primary/40 rounded border border-primary flex items-center justify-center text-[8px] font-semibold shrink-0">
                                      Logo
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <div className="h-2.5 bg-foreground/70 rounded relative">
                                        <span className="absolute -top-3 left-0 text-[8px] text-muted-foreground">
                                          Title
                                        </span>
                                      </div>
                                      <div className="h-1.5 bg-foreground/40 rounded relative">
                                        <span className="absolute -bottom-3 left-0 text-[8px] text-muted-foreground">
                                          Description
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  {/* Breadcrumb */}
                                  <div className="h-2 bg-foreground/30 rounded w-1/2 relative mt-2">
                                    <span className="absolute -top-3 left-0 text-[8px] text-muted-foreground">
                                      Breadcrumb
                                    </span>
                                  </div>
                                  {/* Sidebar + bordered product grid */}
                                  <div className="flex gap-2 pt-2">
                                    <div className="w-1/4 h-20 bg-secondary rounded border-2 p-1.5 text-[9px] font-semibold flex items-center justify-center">
                                      Sidebar
                                    </div>
                                    <div className="flex-1 grid grid-cols-3 gap-1.5">
                                      {["Product", "Product", "Product"].map(
                                        (label, i) => (
                                          <div
                                            key={i}
                                            className="h-20 bg-primary/30 rounded border-2 border-primary/50 flex items-center justify-center text-[8px] font-medium"
                                          >
                                            {label}
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                  <p className="text-[10px] mt-1 font-medium text-foreground/70">
                                    Logo · Title · Description · Breadcrumb ·
                                    Sidebar · Bordered Grid
                                  </p>
                                </div>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Choose how your store page will look to customers
                            </p>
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
