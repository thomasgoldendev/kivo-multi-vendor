import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { productApi, type ProductSummary } from "@/api/product.api";
import { storeApi, type StoreName } from "@/api/store.api";
import { productTagApi } from "@/api/product-tag.api";
import { categoryApi, type CategoryWithSubs } from "@/api/category.api";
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
import { TablePagination } from "@/components/ui/table-pagination";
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

const productFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string(),
  price: z.string().min(1, "Price is required"),
  displayPrice: z.string(),
  stock: z.string(),
  status: z.enum(["AVAILABLE", "UNAVAILABLE"]),
  subcategoryId: z.string(),
  storeId: z.string(),
  tagIds: z.array(z.number()),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function ProductsPanel() {
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<CategoryWithSubs[]>([]);
  const [stores, setStores] = useState<StoreName[]>([]);
  const [allTags, setAllTags] = useState<ProductTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProductSummary | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const defaultValues: ProductFormValues = {
    name: "",
    description: "",
    price: "",
    displayPrice: "",
    stock: "",
    status: "AVAILABLE",
    subcategoryId: "",
    storeId: "",
    tagIds: [],
  };

  const {
    register,
    reset,
    control,
    watch,
    setValue,
    handleSubmit: handleFormSubmit,
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });

  const load = async (pageNum = page) => {
    setLoading(true);
    try {
      const [result, cats, sts, tagsResult] = await Promise.all([
        productApi.getAll(pageNum),
        categories.length
          ? Promise.resolve(categories)
          : categoryApi.getNamesAndSubcategories(),
        stores.length ? Promise.resolve(stores) : storeApi.getNames(),
        allTags.length
          ? Promise.resolve({ data: allTags })
          : productTagApi.getAll(1, 100),
      ]);
      setItems(result.data);
      setTotalPages(result.meta.totalPages);
      setCategories(cats);
      setStores(sts);
      setAllTags(tagsResult.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page]);

  const openCreate = () => {
    setEditItem(null);
    setSelectedCategoryId("");
    reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: ProductSummary) => {
    setEditItem(item);
    reset({
      name: item.name,
      description: item.description ?? "",
      price: String(item.price),
      displayPrice: String(item.displayPrice),
      stock: String(item.stock),
      status: item.status,
      subcategoryId: String(item.subcategoryId),
      storeId: String(item.storeId),
      tagIds: item.tags.map((t) => t.id),
    });
    setDialogOpen(true);
  };

  const submitProduct = async (values: ProductFormValues) => {
    if (!values.name.trim() || !values.price) return;
    try {
      if (editItem) {
        await productApi.update(editItem.id, {
          name: values.name.trim(),
          description: values.description,
          price: Number(values.price),
          displayPrice: Number(values.displayPrice || values.price),
          stock: Number(values.stock || 0),
          status: values.status,
          tagIds: values.tagIds,
        });
      } else {
        if (!values.storeId || !values.subcategoryId) return;
        await productApi.create({
          name: values.name.trim(),
          description: values.description,
          price: Number(values.price),
          displayPrice: Number(values.displayPrice || values.price),
          stock: Number(values.stock || 0),
          storeId: Number(values.storeId),
          subcategoryId: Number(values.subcategoryId),
          tagIds: values.tagIds,
        });
      }
      setDialogOpen(false);
      reset(defaultValues);
      load(page);
    } catch (e) {
      console.error("Product save failed:", e);
    }
  };

  const handleDelete = async (id: number) => {
    await productApi.remove(id);
    load(page);
  };

  const filteredSubcategories = selectedCategoryId
    ? (categories.find((c) => c.id === Number(selectedCategoryId))
        ?.subcategories ?? [])
    : [];

  const selectedTagIds = watch("tagIds") ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Products</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>Add Product</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editItem ? "Edit Product" : "New Product"}
              </DialogTitle>
              <DialogDescription>
                {editItem
                  ? "Update the product details."
                  : "Fill in the product details."}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleFormSubmit(submitProduct)}>
              <div className="grid gap-3">
                <div className="space-y-1">
                  <Label>Name</Label>
                  <Input {...register("name")} />
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Input {...register("description")} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Price</Label>
                    <Input type="number" {...register("price")} />
                  </div>
                  <div className="space-y-1">
                    <Label>Display Price</Label>
                    <Input type="number" {...register("displayPrice")} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Stock</Label>
                    <Input type="number" {...register("stock")} />
                  </div>
                  <div className="space-y-1">
                    <Label>Status</Label>
                    <Controller
                      control={control}
                      name="status"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AVAILABLE">Available</SelectItem>
                            <SelectItem value="UNAVAILABLE">
                              Unavailable
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
                {!editItem && (
                  <>
                    <div className="space-y-1">
                      <Label>Store</Label>
                      <Controller
                        control={control}
                        name="storeId"
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select store" />
                            </SelectTrigger>
                            <SelectContent>
                              {stores.map((s) => (
                                <SelectItem key={s.id} value={String(s.id)}>
                                  {s.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Category</Label>
                      <Select
                        value={selectedCategoryId}
                        onValueChange={(val) => {
                          setSelectedCategoryId(val);
                          setValue("subcategoryId", "");
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label>Subcategory</Label>
                      <Controller
                        control={control}
                        name="subcategoryId"
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={!selectedCategoryId}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue
                                placeholder={
                                  selectedCategoryId
                                    ? "Select subcategory"
                                    : "Select a category first"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {filteredSubcategories.map((s) => (
                                <SelectItem key={s.id} value={String(s.id)}>
                                  {s.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                  </>
                )}
                {allTags.length > 0 && (
                  <div className="space-y-1">
                    <Label>Tags</Label>
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto rounded-md border p-2">
                      {allTags.map((tag) => {
                        const toggled = selectedTagIds.includes(tag.id);
                        const toggle = () => {
                          const current = watch("tagIds") ?? [];
                          const next = toggled
                            ? current.filter((id) => id !== tag.id)
                            : [...current, tag.id];
                          setValue("tagIds", next, { shouldDirty: true });
                        };

                        return (
                          <Button
                            type="button"
                            key={tag.id}
                            variant={toggled ? "default" : "outline"}
                            size="sm"
                            className="h-7 rounded-full px-3"
                            onClick={toggle}
                          >
                            {tag.name}
                          </Button>
                        );
                      })}
                    </div>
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

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Store</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell>{item.store?.name ?? `#${item.storeId}`}</TableCell>
                <TableCell>${item.price.toFixed(2)}</TableCell>
                <TableCell>{item.stock}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      item.status === "AVAILABLE" ? "default" : "secondary"
                    }
                  >
                    {item.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {item.tags?.map((t) => (
                      <Badge key={t.id} variant="outline">
                        {t.name}
                      </Badge>
                    ))}
                  </div>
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
                        <AlertDialogTitle>Delete product?</AlertDialogTitle>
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
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center text-muted-foreground"
                >
                  No products yet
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
