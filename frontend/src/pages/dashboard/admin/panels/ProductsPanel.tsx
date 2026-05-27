import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { productApi, type ProductSummary } from "@/api/product.api";
import type { VerificationStatus } from "@/types";
import { useCategoryStore } from "@/stores/category.store";
import { productImageApi } from "@/api/product-image.api";
import { PRODUCT_STATUSES } from "@/constants/enums";
import { placeholderProduct } from "@/constants/placeholders";
import { useAuthStore } from "@/stores/auth.store";
import {
  useAdminProducts,
  useAdminStoreNames,
  useAdminAllProductTags,
  adminKeys,
} from "@/hooks/useAdminDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  status: z.enum(PRODUCT_STATUSES),
  subcategoryId: z.string(),
  storeId: z.string(),
  tagIds: z.array(z.number()),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

function ReviewBadge({
  aiReviewed,
  adminReviewed,
  aiReviewNote,
  verificationStatus,
}: {
  aiReviewed: boolean;
  adminReviewed: boolean;
  aiReviewNote?: string | null;
  verificationStatus?: string;
}) {
  if (adminReviewed) {
    const isApproved = verificationStatus === 'APPROVED';
    return (
      <span
        title={aiReviewNote ?? undefined}
        className={`inline-flex items-center gap-1 text-xs font-medium rounded px-1.5 py-0.5 cursor-help border ${
          isApproved
            ? 'text-green-700 bg-green-50 border-green-200'
            : 'text-red-700 bg-red-50 border-red-200'
        }`}
      >
        {isApproved ? '✓ Admin Approved' : '⚠ Admin Flagged'}
      </span>
    );
  }
  if (aiReviewed) {
    const isApproved = verificationStatus === 'APPROVED';
    return (
      <span
        title={aiReviewNote ?? undefined}
        className={`inline-flex items-center gap-1 text-xs font-medium rounded px-1.5 py-0.5 cursor-help border ${
          isApproved
            ? 'text-blue-700 bg-blue-50 border-blue-200'
            : 'text-amber-700 bg-amber-50 border-amber-200'
        }`}
      >
        {isApproved ? '✓ AI Approved' : '⚠ AI Flagged'}
      </span>
    );
  }
  return <span className="text-muted-foreground text-xs">—</span>;
}

export default function ProductsPanel() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";
  const categories = useCategoryStore((s) => s.categories);
  const loadCategories = useCategoryStore((s) => s.load);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProductSummary | null>(null);
  const [detailItem, setDetailItem] = useState<ProductSummary | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState<VerificationStatus | undefined>(undefined);
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<
    { id: number; url: string }[]
  >([]);

  const { data, isLoading: loading } = useAdminProducts(page, search, verificationFilter);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const { data: storeNamesData } = useAdminStoreNames();
  const stores = storeNamesData ?? [];

  const { data: allTagsData } = useAdminAllProductTags();
  const allTags = allTagsData?.data ?? [];

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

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

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: adminKeys.products(page, search, verificationFilter),
    });

  const openCreate = () => {
    setEditItem(null);
    setSelectedCategoryId("");
    setPendingImages([]);
    setExistingImages([]);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = async (item: ProductSummary) => {
    setEditItem(item);
    setPendingImages([]);
    form.reset({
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
      // For new products, kick off AI verification only after images are
      // uploaded — the screening needs the image files to exist on disk.
      // Skip when there are no images (nothing to screen visually).
      if (!editItem && pendingImages.length > 0) {
        await productApi.submitForVerification(productId);
      }
      setPendingImages([]);
      setDialogOpen(false);
      form.reset(defaultValues);
      invalidate();
    } catch (e) {
      const msg: string =
        getApiError(e) ?? (e instanceof Error ? e.message : undefined) ?? "Failed to save product";
      form.setError("root", { message: msg });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await productApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete product");
    }
  };

  const handleToggleBan = async (item: ProductSummary) => {
    try {
      if (item.isBanned) await productApi.unban(item.id);
      else await productApi.ban(item.id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update product");
    }
  };


  const filteredSubcategories = selectedCategoryId
    ? (categories.find((c) => c.id === Number(selectedCategoryId))
        ?.subcategories ?? [])
    : [];

  const selectedTagIds = form.watch("tagIds") ?? [];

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
          {!isAdmin && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openCreate}>Add Product</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg flex max-h-[90vh] flex-col">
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
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(submitProduct)}
                    className="flex min-h-0 flex-col overflow-hidden"
                  >
                    <div className="flex-1 overflow-y-auto pr-1">
                      <div className="grid gap-3">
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
                        <div className="grid grid-cols-2 gap-3">
                          <FormField
                            control={form.control}
                            name="price"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Price</FormLabel>
                                <FormControl>
                                  <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="displayPrice"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Display Price</FormLabel>
                                <FormControl>
                                  <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <FormField
                            control={form.control}
                            name="stock"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Stock</FormLabel>
                                <FormControl>
                                  <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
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
                                    <SelectItem value="AVAILABLE">
                                      Available
                                    </SelectItem>
                                    <SelectItem value="UNAVAILABLE">
                                      Unavailable
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        {!editItem && (
                          <>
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
                                        <SelectItem
                                          key={s.id}
                                          value={String(s.id)}
                                        >
                                          {s.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="space-y-1">
                              <Label>Category</Label>
                              <Select
                                value={selectedCategoryId}
                                onValueChange={(val) => {
                                  setSelectedCategoryId(val);
                                  form.setValue("subcategoryId", "");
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
                            <FormField
                              control={form.control}
                              name="subcategoryId"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Subcategory</FormLabel>
                                  <Select
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    disabled={!selectedCategoryId}
                                  >
                                    <FormControl>
                                      <SelectTrigger className="w-full">
                                        <SelectValue
                                          placeholder={
                                            selectedCategoryId
                                              ? "Select subcategory"
                                              : "Select a category first"
                                          }
                                        />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {filteredSubcategories.map((s) => (
                                        <SelectItem
                                          key={s.id}
                                          value={String(s.id)}
                                        >
                                          {s.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </>
                        )}
                        {allTags.length > 0 && (
                          <div className="space-y-1">
                            <Label>Tags</Label>
                            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto rounded-md border p-2">
                              {allTags.map((tag) => {
                                const toggled = selectedTagIds.includes(tag.id);
                                const toggle = () => {
                                  // eslint-disable-next-line react-hooks/incompatible-library
                                  const current = form.watch("tagIds") ?? [];
                                  const next = toggled
                                    ? current.filter((id) => id !== tag.id)
                                    : [...current, tag.id];
                                  form.setValue("tagIds", next, {
                                    shouldDirty: true,
                                  });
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
                    </div>
                    <DialogFooter className="border-t pt-4 flex-col gap-2 items-stretch sm:items-end">
                      {form.formState.errors.root && (
                        <p className="text-sm text-destructive text-center sm:text-right">
                          {form.formState.errors.root.message}
                        </p>
                      )}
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

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <>
          {/* Verification filter tabs */}
          <div className="flex gap-1 border-b pb-1">
            {([undefined, "PENDING", "APPROVED", "REJECTED"] as (VerificationStatus | undefined)[]).map((v) => (
              <button
                key={v ?? "all"}
                type="button"
                onClick={() => { setVerificationFilter(v); setPage(1); }}
                className={`px-3 py-1.5 text-sm rounded-t font-medium transition-colors ${
                  verificationFilter === v
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {v ?? "All"}
              </button>
            ))}
          </div>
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
              <TableHead>Verification</TableHead>
              <TableHead>Review</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow
                key={item.id}
                className={`cursor-pointer hover:bg-muted/50 ${item.isBanned ? "bg-destructive/10" : ""}`}
                onClick={() => setDetailItem(item)}
              >
                <TableCell>{item.id}</TableCell>
                <TableCell>
                  <img
                    src={
                      item.thumbnail?.url ??
                      (item.images?.[0]?.url ?? placeholderProduct)
                    }
                    alt={item.name}
                    className="h-10 w-10 rounded object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = placeholderProduct;
                    }}
                  />
                </TableCell>
                <TableCell>
                  {item.name}
                  {item.isBanned && (
                    <Badge variant="destructive" className="ml-2 text-xs">
                      Banned
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{item.store?.name ?? `#${item.storeId}`}</TableCell>
                <TableCell>{item.price.toFixed(2)} TND</TableCell>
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
                  <Badge
                    variant={
                      item.verificationStatus === "APPROVED"
                        ? "default"
                        : item.verificationStatus === "REJECTED"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {item.verificationStatus}
                  </Badge>
                </TableCell>
                <TableCell>
                  <ReviewBadge
                    aiReviewed={item.aiReviewed}
                    adminReviewed={item.adminReviewed}
                    aiReviewNote={item.aiReviewNote}
                    verificationStatus={item.verificationStatus}
                  />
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
                  {isAdmin && (
                    <Button
                      variant={item.isBanned ? "outline" : "secondary"}
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleBan(item);
                      }}
                    >
                      {item.isBanned ? "Unban" : "Ban"}
                    </Button>
                  )}
                  {!isAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(item);
                      }}
                    >
                      Edit
                    </Button>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={(e) => e.stopPropagation()}
                      >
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
                  colSpan={10}
                  className="text-center text-muted-foreground"
                >
                  No products yet
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        </>
      )}
      <TablePagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {/* Product Detail Dialog */}
      <Dialog
        open={!!detailItem}
        onOpenChange={(open) => {
          if (!open) setDetailItem(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Product Details</DialogTitle>
            <DialogDescription>
              Read-only view of the product.
            </DialogDescription>
          </DialogHeader>
          {detailItem && (
            <div className="space-y-3 text-sm">
              {/* Images */}
              {detailItem.images?.length || detailItem.thumbnail?.url ? (
                <div className="flex flex-wrap gap-2">
                  {(detailItem.images?.length
                    ? detailItem.images
                    : [{ id: -1, url: detailItem.thumbnail!.url }]
                  ).map((img) => (
                    <img
                      key={img.id}
                      src={img.url}
                      className="h-20 w-20 rounded object-cover border"
                      alt=""
                    />
                  ))}
                </div>
              ) : (
                <img
                  src={placeholderProduct}
                  className="h-20 w-20 rounded object-cover border"
                  alt=""
                />
              )}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div>
                  <span className="font-medium text-muted-foreground">ID</span>
                  <p>{detailItem.id}</p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    Status
                  </span>
                  <p>
                    <Badge
                      variant={
                        detailItem.status === "AVAILABLE"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {detailItem.status}
                    </Badge>
                  </p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    Ban Status
                  </span>
                  <p>
                    {detailItem.isBanned ? (
                      <Badge variant="destructive">Banned</Badge>
                    ) : (
                      <Badge variant="outline">Active</Badge>
                    )}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    Verification
                  </span>
                  <p>
                    <Badge
                      variant={
                        detailItem.verificationStatus === "APPROVED"
                          ? "default"
                          : detailItem.verificationStatus === "REJECTED"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {detailItem.verificationStatus}
                    </Badge>
                  </p>
                </div>
                {detailItem.verificationNote && (
                  <div className="col-span-2">
                    <span className="font-medium text-muted-foreground">
                      Rejection Note
                    </span>
                    <p className="text-destructive">{detailItem.verificationNote}</p>
                  </div>
                )}
                <div className="col-span-2">
                  <span className="font-medium text-muted-foreground">
                    Name
                  </span>
                  <p>{detailItem.name}</p>
                </div>
                {detailItem.description && (
                  <div className="col-span-2">
                    <span className="font-medium text-muted-foreground">
                      Description
                    </span>
                    <p className="whitespace-pre-wrap">
                      {detailItem.description}
                    </p>
                  </div>
                )}
                <div>
                  <span className="font-medium text-muted-foreground">
                    Price
                  </span>
                  <p>{detailItem.price.toFixed(2)} TND</p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    Display Price
                  </span>
                  <p>{detailItem.displayPrice.toFixed(2)} TND</p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    Stock
                  </span>
                  <p>{detailItem.stock}</p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    Store
                  </span>
                  <p>{detailItem.store?.name ?? `#${detailItem.storeId}`}</p>
                </div>
                {detailItem.tags?.length ? (
                  <div className="col-span-2">
                    <span className="font-medium text-muted-foreground">
                      Tags
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {detailItem.tags.map((t) => (
                        <Badge key={t.id} variant="outline">
                          {t.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
