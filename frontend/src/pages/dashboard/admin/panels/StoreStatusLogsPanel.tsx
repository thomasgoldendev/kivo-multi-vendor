import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { storeStatusLogApi, storeApi } from "@/api";
import type { StoreStatusLog } from "@/types";
import type { StoreName } from "@/api/store.api";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────
// ZOD SCHEMA
// ─────────────────────────────────────────────────────────────
const storeStatusLogSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  storeId: z.string().min(1, "Please select a store"),
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"]),
  reason: z.string().optional(),
  isResolved: z.boolean().default(false),
});

type StoreStatusLogFormInput = z.input<typeof storeStatusLogSchema>;
type StoreStatusLogFormOutput = z.output<typeof storeStatusLogSchema>;

const defaultValues: StoreStatusLogFormInput = {
  title: "",
  description: "",
  storeId: "",
  status: "PENDING",
  reason: "",
  isResolved: false,
};

// ─────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────
export default function StoreStatusLogsPanel() {
  const [items, setItems] = useState<StoreStatusLog[]>([]);
  const [stores, setStores] = useState<StoreName[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<StoreStatusLog | null>(null);

  const form = useForm<
    StoreStatusLogFormInput,
    unknown,
    StoreStatusLogFormOutput
  >({
    resolver: zodResolver(storeStatusLogSchema),
    defaultValues,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [logs, sts] = await Promise.all([
        storeStatusLogApi.getAll(),
        storeApi.getNames(),
      ]);
      setItems(logs);
      setStores(sts);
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
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openTreat = (item: StoreStatusLog) => {
    setEditItem(item);
    form.reset({
      title: item.title,
      description: item.description ?? "",
      storeId: String(item.storeId),
      status: item.status,
      reason: item.reason ?? "",
      isResolved: item.isResolved,
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: StoreStatusLogFormOutput) => {
    try {
      const data = {
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
        storeId: Number(values.storeId),
        status: values.status,
        reason: (values.reason || undefined) as
          | (typeof REASONS)[number]
          | undefined,
      };

      if (editItem) {
        await storeStatusLogApi.update(editItem.id, {
          ...data,
          isResolved: values.isResolved,
        });
      } else {
        await storeStatusLogApi.create(data);
      }

      setDialogOpen(false);
      form.reset(defaultValues);
      load();
    } catch (e) {
      console.error("Status log save failed:", e);
    }
  };

  const handleDelete = async (id: number) => {
    await storeStatusLogApi.remove(id);
    load();
  };

  const getStoreName = (id: number) =>
    stores.find((s) => s.id === id)?.name ?? `#${id}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Store Status Logs</h2>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>Add Log</Button>
          </DialogTrigger>

          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editItem ? "Treat Status Log" : "New Status Log"}
              </DialogTitle>
              <DialogDescription>
                {editItem
                  ? "Update the store status log and mark it as resolved if needed."
                  : "Create a new store status log entry."}
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-3"
              >
                {/* Store */}
                <FormField
                  control={form.control}
                  name="storeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Store</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select store" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {stores.map((s) => (
                            <SelectItem key={s.id} value={String(s.id)}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Title */}
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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

                {/* Status + Reason */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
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
                            {STATUSES.map((s) => (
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
                    control={form.control}
                    name="reason"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reason (optional)</FormLabel>
                        <Select
                          value={field.value ?? ""}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="None" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {REASONS.map((r) => (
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
                </div>

                {/* isResolved — edit only */}
                {editItem && (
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
                )}

                <DialogFooter>
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting
                      ? "Saving..."
                      : editItem
                        ? "Save"
                        : "Create"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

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
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{getStoreName(item.storeId)}</TableCell>
                <TableCell>{item.title}</TableCell>
                <TableCell>
                  <Badge variant="outline">{item.status}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{item.reason}</Badge>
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
                          This will permanently delete this status log.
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
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center text-muted-foreground"
                >
                  No status logs yet
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
