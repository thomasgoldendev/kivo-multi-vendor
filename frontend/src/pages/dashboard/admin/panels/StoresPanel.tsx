import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { storeApi, type StoreSummary } from "@/api/store.api";
import { userApi } from "@/api";
import type { StoreStatus, User } from "@/types";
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
  DialogTrigger,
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

const statusVariant: Record<
  StoreStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  ACTIVE: "default",
  PENDING: "outline",
  SUSPENDED: "secondary",
  REJECTED: "destructive",
};

const FALLBACK_STATUS: StoreStatus = "PENDING";

const storeFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  logoUrl: z.string(),
  userId: z.string(),
});

type StoreFormValues = z.infer<typeof storeFormSchema>;

export default function StoresPanel() {
  const [items, setItems] = useState<StoreSummary[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<StoreSummary | null>(null);
  const [historyStore, setHistoryStore] = useState<StoreSummary | null>(null);

  const defaultValues: StoreFormValues = {
    name: "",
    description: "",
    logoUrl: "",
    userId: "",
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

  const load = async () => {
    setLoading(true);
    try {
      const [stores, allUsers] = await Promise.all([
        storeApi.getAll(),
        userApi.getAll(),
      ]);
      setItems(stores);
      setUsers(allUsers);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditItem(null);
    reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: StoreSummary) => {
    setEditItem(item);
    reset({
      name: item.name,
      description: item.description,
      logoUrl: item.logoUrl ?? "",
      userId: item.userId,
    });
    setDialogOpen(true);
  };

  const submitStore = async (values: StoreFormValues) => {
    if (!values.name.trim() || !values.description.trim()) return;
    if (!editItem && !values.userId) return;

    const data = {
      name: values.name.trim(),
      description: values.description.trim(),
      logoUrl: values.logoUrl.trim() || undefined,
    };

    if (editItem) {
      await storeApi.update(editItem.id, data);
    } else {
      await storeApi.create({ ...data, userId: values.userId });
    }

    setDialogOpen(false);
    reset(defaultValues);
    load();
  };

  const handleDelete = async (id: number) => {
    await storeApi.remove(id);
    load();
  };

  const getSortedLogs = (store: StoreSummary) => {
    return [...(store.statusLogs ?? [])].sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );
  };

  const getDisplayStatus = (store: StoreSummary): StoreStatus => {
    const latestStatus = getSortedLogs(store)[0]?.status;
    return latestStatus ?? FALLBACK_STATUS;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Stores</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>Add Store</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editItem ? "Edit Store" : "New Store"}</DialogTitle>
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
                  <Label>Logo URL (optional)</Label>
                  <Input {...register("logoUrl")} placeholder="https://..." />
                </div>
                <div className="space-y-1">
                  <Label>Status</Label>
                  <p className="text-sm text-muted-foreground">
                    Derived from latest status log.
                  </p>
                </div>
                {!editItem && (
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
          <div className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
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

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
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
                {(() => {
                  const displayStatus = getDisplayStatus(item);

                  return (
                    <>
                      <TableCell>{item.id}</TableCell>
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
                        <Badge variant={statusVariant[displayStatus]}>
                          {displayStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {users.find((u) => u.id === item.userId)?.name ??
                          "Unknown"}
                      </TableCell>
                      <TableCell>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </Button>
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
                                This will permanently delete "{item.name}".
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
                      </TableCell>
                    </>
                  );
                })()}
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground"
                >
                  No stores yet
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
