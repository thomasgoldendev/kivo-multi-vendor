import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import {
  subCategoryApi,
  type SubCategorySummary,
} from "@/api/sub-category.api";
import {
  useAdminSubCategories,
  useAdminCategoryNames,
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
import { TablePagination } from "@/components/ui/table-pagination";
import { useAuthStore } from "@/stores/auth.store";

const subCategoryFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  categoryId: z.string().min(1, "Category is required"),
});

type SubCategoryFormValues = z.infer<typeof subCategoryFormSchema>;

function SubCategoriesPanelContent() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<SubCategorySummary | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading: loading } = useAdminSubCategories(page, search);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const { data: categoryNamesData } = useAdminCategoryNames();
  const categories = categoryNamesData ?? [];

  const defaultValues: SubCategoryFormValues = {
    name: "",
    categoryId: "",
  };

  const form = useForm<SubCategoryFormValues>({
    resolver: zodResolver(subCategoryFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: adminKeys.subCategories(page, search),
    });

  const openCreate = () => {
    setEditItem(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: SubCategorySummary) => {
    setEditItem(item);
    form.reset({
      name: item.name,
      categoryId: String(item.categoryId),
    });
    setDialogOpen(true);
  };

  const submitSubCategory = async (values: SubCategoryFormValues) => {
    if (!values.name.trim() || !values.categoryId) return;

    try {
      if (editItem) {
        await subCategoryApi.update(editItem.id, {
          name: values.name.trim(),
          categoryId: Number(values.categoryId),
        });
      } else {
        await subCategoryApi.create({
          name: values.name.trim(),
          categoryId: Number(values.categoryId),
        });
      }

      setDialogOpen(false);
      form.reset(defaultValues);
      invalidate();
    } catch (e) {
      const msg = getApiError(e) ?? "Failed to save subcategory";
      form.setError("root", { message: msg });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await subCategoryApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete subcategory");
    }
  };

  const getCategoryName = (id: number) =>
    categories.find((c) => c.id === id)?.name ?? `#${id}`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">Subcategories</h2>
          <p className="text-sm text-muted-foreground">
            Organize products into subcategories under each category.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search subcategories..."
            className="w-60"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>Add Subcategory</Button>
            </DialogTrigger>
            <DialogContent className="flex max-h-[90vh] flex-col">
              <DialogHeader>
                <DialogTitle>
                  {editItem ? "Edit Subcategory" : "New Subcategory"}
                </DialogTitle>
                <DialogDescription>
                  {editItem
                    ? "Update the subcategory."
                    : "Select a category and enter a name."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(submitSubCategory)}
                  className="flex min-h-0 flex-col overflow-hidden"
                >
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                    <FormField
                      control={form.control}
                      name="categoryId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select a category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {categories.map((c) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                  {c.name}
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
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Subcategory name" {...field} />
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
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell>{getCategoryName(item.categoryId)}</TableCell>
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
                        <AlertDialogTitle>Delete subcategory?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete &ldquo;{item.name}&rdquo;
                          and all products assigned to it. This action cannot be
                          undone.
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
                  colSpan={5}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No subcategories yet. Add one to group products under a
                  category.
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

export default function SubCategoriesPanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Sub-Categories</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <SubCategoriesPanelContent />;
}
