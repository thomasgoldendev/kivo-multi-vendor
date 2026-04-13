import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { productTagApi } from "@/api";
import type { ProductTag } from "@/types";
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
import { TablePagination } from "@/components/ui/table-pagination";

const productTagFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

type ProductTagFormValues = z.infer<typeof productTagFormSchema>;

export default function ProductTagsPanel() {
  const [items, setItems] = useState<ProductTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProductTag | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");

  const defaultValues: ProductTagFormValues = {
    name: "",
  };

  const {
    register,
    reset,
    handleSubmit: handleFormSubmit,
  } = useForm<ProductTagFormValues>({
    resolver: zodResolver(productTagFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const load = async (pageNum = page) => {
    setLoading(true);
    try {
      const result = await productTagApi.getAll(
        pageNum,
        10,
        search || undefined,
      );
      setItems(result.data);
      setTotalPages(result.meta.totalPages);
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

  const openEdit = (item: ProductTag) => {
    setEditItem(item);
    reset({ name: item.name });
    setDialogOpen(true);
  };

  const submitTag = async (values: ProductTagFormValues) => {
    if (!values.name.trim()) return;
    if (editItem) {
      await productTagApi.update(editItem.id, { name: values.name.trim() });
    } else {
      await productTagApi.create({ name: values.name.trim() });
    }
    setDialogOpen(false);
    reset(defaultValues);
    load(page);
  };

  const handleDelete = async (id: number) => {
    await productTagApi.remove(id);
    load(page);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Product Tags</h2>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search tags..."
            className="w-60"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>Add Tag</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editItem ? "Edit Tag" : "New Tag"}</DialogTitle>
                <DialogDescription>
                  {editItem
                    ? "Update the tag name."
                    : "Enter a name for the new tag."}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleFormSubmit(submitTag)}>
                <div className="space-y-2">
                  <Label htmlFor="tag-name">Name</Label>
                  <Input
                    id="tag-name"
                    {...register("name")}
                    placeholder="Tag name"
                  />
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
                <TableCell
                  colSpan={3}
                  className="text-center text-muted-foreground"
                >
                  No tags yet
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
