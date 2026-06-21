import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { categoryApi, type CategorySummary } from "@/api/category.api";
import { useAdminCategories, adminKeys } from "@/hooks/useAdminDashboard";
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

const categoryFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

function CategoriesPanelContent() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<CategorySummary | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading: loading } = useAdminCategories(page, search);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const defaultValues: CategoryFormValues = {
    name: "",
  };

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: adminKeys.categories(page, search),
    });

  const openCreate = () => {
    setEditItem(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: CategorySummary) => {
    setEditItem(item);
    form.reset({ name: item.name });
    setDialogOpen(true);
  };

  const submitCategory = async (values: CategoryFormValues) => {
    if (!values.name.trim()) return;
    try {
      if (editItem) {
        await categoryApi.update(editItem.id, { name: values.name.trim() });
      } else {
        await categoryApi.create({ name: values.name.trim() });
      }
      setDialogOpen(false);
      form.reset(defaultValues);
      invalidate();
    } catch (e) {
      const msg = getApiError(e) ?? "Failed to save category";
      form.setError("root", { message: msg });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await categoryApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete category");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Categories</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Organize the catalog into top-level categories.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            aria-label="Search categories"
            placeholder="Search categories..."
            className="w-60"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>Add Category</Button>
            </DialogTrigger>
            <DialogContent className="flex max-h-[90vh] flex-col">
              <DialogHeader>
                <DialogTitle>
                  {editItem ? "Edit Category" : "New Category"}
                </DialogTitle>
                <DialogDescription>
                  {editItem
                    ? "Update the category name."
                    : "Enter a name for the new category."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(submitCategory)}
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
                            <Input placeholder="Category name" {...field} />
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
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.name}</TableCell>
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
                        <AlertDialogTitle>Delete category?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete &ldquo;{item.name}&rdquo;
                          along with all its subcategories and associated
                          products. This action cannot be undone.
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
                <TableCell colSpan={4} className="h-28 text-center">
                  <p className="font-medium">No categories yet</p>
                  <p className="text-sm text-muted-foreground">
                    {search
                      ? "No categories match your search."
                      : "Add your first category to start organizing products."}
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

export default function CategoriesPanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Categories</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <CategoriesPanelContent />;
}
