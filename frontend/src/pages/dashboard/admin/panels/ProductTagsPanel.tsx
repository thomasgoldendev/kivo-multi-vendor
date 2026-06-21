import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { productTagApi } from "@/api";
import type { ProductTag } from "@/types";
import { useAdminProductTags, adminKeys } from "@/hooks/useAdminDashboard";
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
import { TablePagination } from "@/components/ui/table-pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/stores/auth.store";

const productTagFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

type ProductTagFormValues = z.infer<typeof productTagFormSchema>;

function ProductTagsPanelContent() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProductTag | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading: loading } = useAdminProductTags(page, search);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const defaultValues: ProductTagFormValues = {
    name: "",
  };

  const form = useForm<ProductTagFormValues>({
    resolver: zodResolver(productTagFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: adminKeys.productTags(page, search),
    });

  const openCreate = () => {
    setEditItem(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: ProductTag) => {
    setEditItem(item);
    form.reset({ name: item.name });
    setDialogOpen(true);
  };

  const submitTag = async (values: ProductTagFormValues) => {
    if (!values.name.trim()) return;
    try {
      if (editItem) {
        await productTagApi.update(editItem.id, { name: values.name.trim() });
      } else {
        await productTagApi.create({ name: values.name.trim() });
      }
      setDialogOpen(false);
      form.reset(defaultValues);
      invalidate();
    } catch (e) {
      const msg = getApiError(e) ?? "Failed to save tag";
      form.setError("root", { message: msg });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await productTagApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete tag");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Product Tags</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Reusable labels sellers can attach to products for filtering.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            aria-label="Search tags"
            placeholder="Search tags..."
            className="w-60"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>Add Tag</Button>
            </DialogTrigger>
            <DialogContent className="flex max-h-[90vh] flex-col">
              <DialogHeader>
                <DialogTitle>{editItem ? "Edit Tag" : "New Tag"}</DialogTitle>
                <DialogDescription>
                  {editItem
                    ? "Update the tag name."
                    : "Enter a name for the new tag."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(submitTag)}
                  className="flex min-h-0 flex-col overflow-hidden"
                >
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Tag name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.name}</TableCell>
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
                        <AlertDialogTitle>Delete tag?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the tag &ldquo;
                          {item.name}&rdquo; and remove it from all products.
                          This action cannot be undone.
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
                <TableCell colSpan={3} className="h-28 text-center">
                  <p className="font-medium">No tags yet</p>
                  <p className="text-sm text-muted-foreground">
                    {search
                      ? "No tags match your search."
                      : "Create tags to help sellers categorize their products."}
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

export default function ProductTagsPanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Product Tags</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <ProductTagsPanelContent />;
}
