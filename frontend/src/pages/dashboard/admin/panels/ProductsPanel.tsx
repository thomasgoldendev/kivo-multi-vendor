import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { productApi, type ProductSummary } from "@/api/product.api";
import { storeApi, type StoreName } from "@/api/store.api";
import { productTagApi } from "@/api/product-tag.api";
import { useCategoryStore } from "@/stores/category.store";
import { productImageApi } from "@/api/product-image.api";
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
  const categories = useCategoryStore((s) => s.categories);
  const loadCategories = useCategoryStore((s) => s.load);
  const [stores, setStores] = useState<StoreName[]>([]);
  const [allTags, setAllTags] = useState<ProductTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProductSummary | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [imageIndexes, setImageIndexes] = useState<Record<number, number>>({});
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<
    { id: number; url: string }[]
  >([]);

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

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const load = async (pageNum = page) => {
    setLoading(true);
    try {
      loadCategories();
      const [result, sts, tagsResult] = await Promise.all([
        productApi.getDashboard(pageNum, 20, "newest", search || undefined),
        stores.length ? Promise.resolve(stores) : storeApi.getNames(),
        allTags.length
          ? Promise.resolve({ data: allTags })
          : productTagApi.getAll(1, 100),
      ]);
      setItems(result.data);
      setTotalPages(result.meta.totalPages);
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
  }, [page, search]);

  const openCreate = () => {
    setEditItem(null);
    setSelectedCategoryId("");
    setPendingImages([]);
    setExistingImages([]);
    reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = async (item: ProductSummary) => {
    setEditItem(item);
    setPendingImages([]);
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
    try {
      const full = await productApi.getById(item.id);
      setExistingImages(full.images ?? []);
    } catch {
      setExistingImages([]);
    }
    setDialogOpen(true);
  };

  const submitProduct = async (values: ProductFormValues) => {
    if (!values.name.trim() || !values.price) return;
    try {
      let productId: number;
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
        productId = editItem.id;
      } else {
        if (!values.storeId || !values.subcategoryId) return;
        const created = await productApi.create({
          name: values.name.trim(),
          description: values.description,
          price: Number(values.price),
          displayPrice: Number(values.displayPrice || values.price),
          stock: Number(values.stock || 0),
          storeId: Number(values.storeId),
          subcategoryId: Number(values.subcategoryId),
          tagIds: values.tagIds,
        });
        productId = created.id;
      }
      for (const file of pendingImages) {
        await productApi.uploadImage(productId, file);
      }
      setPendingImages([]);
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
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search products..."
            className="w-60"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>Add Product</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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
                              <SelectItem value="AVAILABLE">
                                Available
                              </SelectItem>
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
                  <div className="space-y-1">
                    <Label>Images</Label>
                    {existingImages.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-2">
                        {existingImages.map((img) => (
                          <div key={img.id} className="relative">
                            <img
                              src={img.url}
                              className="h-16 w-16 rounded object-cover border"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                productImageApi
                                  .remove(img.id)
                                  .then(() =>
                                    setExistingImages((prev) =>
                                      prev.filter((i) => i.id !== img.id),
                                    ),
                                  )
                              }
                              className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs leading-none"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {pendingImages.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-2">
                        {pendingImages.map((file, idx) => (
                          <div key={idx} className="relative">
                            <img
                              src={URL.createObjectURL(file)}
                              className="h-16 w-16 rounded object-cover border"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPendingImages((prev) =>
                                  prev.filter((_, i) => i !== idx),
                                )
                              }
                              className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs leading-none"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []);
                        if (files.length) {
                          setPendingImages((prev) => [...prev, ...files]);
                          e.target.value = "";
                        }
                      }}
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
              <TableHead>Images</TableHead>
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
                <TableCell>
                  {(() => {
                    const imgs = item.images?.length
                      ? item.images
                      : item.thumbnail?.url
                        ? [{ id: -1, url: item.thumbnail.url }]
                        : [{ id: -1, url: "/uploads/products/no_img.jpg" }];
                    const idx = imageIndexes[item.id] ?? 0;
                    const clampedIdx = Math.min(idx, imgs.length - 1);
                    return (
                      <div className="flex items-center gap-1">
                        {imgs.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setImageIndexes((prev) => ({
                                ...prev,
                                [item.id]:
                                  (clampedIdx - 1 + imgs.length) % imgs.length,
                              }))
                            }
                            className="text-muted-foreground hover:text-foreground"
                          >
                            ‹
                          </button>
                        )}
                        <img
                          src={imgs[clampedIdx].url}
                          alt={item.name}
                          className="h-10 w-10 rounded object-cover"
                        />
                        {imgs.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setImageIndexes((prev) => ({
                                ...prev,
                                [item.id]: (clampedIdx + 1) % imgs.length,
                              }))
                            }
                            className="text-muted-foreground hover:text-foreground"
                          >
                            ›
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </TableCell>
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
                          This will permanently delete &ldquo;{item.name}&rdquo;
                          including all its images. This action cannot be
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
                  colSpan={9}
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
