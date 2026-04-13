import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import {
  subCategoryApi,
  type SubCategorySummary,
} from "@/api/sub-category.api";
import { categoryApi, type CategoryName } from "@/api/category.api";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TablePagination } from "@/components/ui/table-pagination";

const subCategoryFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  categoryId: z.string().min(1, "Category is required"),
});

type SubCategoryFormValues = z.infer<typeof subCategoryFormSchema>;

export default function SubCategoriesPanel() {
  const [items, setItems] = useState<SubCategorySummary[]>([]);
  const [categories, setCategories] = useState<CategoryName[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<SubCategorySummary | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");

  const defaultValues: SubCategoryFormValues = {
    name: "",
    categoryId: "",
  };

  const {
    register,
    control,
    reset,
    handleSubmit: handleFormSubmit,
  } = useForm<SubCategoryFormValues>({
    resolver: zodResolver(subCategoryFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const load = async (pageNum = page) => {
    setLoading(true);
    try {
      const [result, cats] = await Promise.all([
        subCategoryApi.getAll(pageNum, 10, search || undefined),
        categories.length
          ? Promise.resolve(categories)
          : categoryApi.getNames(),
      ]);
      setItems(result.data);
      setTotalPages(result.meta.totalPages);
      setCategories(cats);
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
    reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: SubCategorySummary) => {
    setEditItem(item);
    reset({
      name: item.name,
      categoryId: String(item.categoryId),
    });
    setDialogOpen(true);
  };

  const submitSubCategory = async (values: SubCategoryFormValues) => {
    if (!values.name.trim() || !values.categoryId) return;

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
    reset(defaultValues);
    load(page);
  };

  const handleDelete = async (id: number) => {
    await subCategoryApi.remove(id);
    load(page);
  };

  const getCategoryName = (id: number) =>
    categories.find((c) => c.id === id)?.name ?? `#${id}`;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Subcategories</h2>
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
            <DialogContent>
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
              <form onSubmit={handleFormSubmit(submitSubCategory)}>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Controller
                      control={control}
                      name="categoryId"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((c) => (
                              <SelectItem key={c.id} value={String(c.id)}>
                                {c.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sub-name">Name</Label>
                    <Input
                      id="sub-name"
                      {...register("name")}
                      placeholder="Subcategory name"
                    />
                  </div>
                </div>
                <DialogFooter className="mt-4">
                  <Button type="submit">{editItem ? "Save" : "Create"}</Button>
                </DialogFooter>
              </form>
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
                  className="text-center text-muted-foreground"
                >
                  No subcategories yet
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
