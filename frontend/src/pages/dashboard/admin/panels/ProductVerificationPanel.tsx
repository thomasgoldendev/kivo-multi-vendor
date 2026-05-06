import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { productApi, type ProductSummary } from "@/api/product.api";
import type { VerificationStatus } from "@/types";
import { placeholderProduct } from "@/constants/placeholders";
import { useAdminProducts, adminKeys } from "@/hooks/useAdminDashboard";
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
} from "@/components/ui/alert-dialog";
import { TablePagination } from "@/components/ui/table-pagination";
import { Badge } from "@/components/ui/badge";

const FILTER_TABS: { label: string; value: VerificationStatus | undefined }[] =
  [
    { label: "Pending", value: "PENDING" },
    { label: "Approved", value: "APPROVED" },
    { label: "Rejected", value: "REJECTED" },
    { label: "All", value: undefined },
  ];

function VerificationBadge({ status }: { status: VerificationStatus }) {
  return (
    <Badge
      variant={
        status === "APPROVED"
          ? "default"
          : status === "REJECTED"
            ? "destructive"
            : "secondary"
      }
    >
      {status}
    </Badge>
  );
}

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

export default function ProductVerificationPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<VerificationStatus | undefined>(
    "PENDING",
  );
  const [detailItem, setDetailItem] = useState<ProductSummary | null>(null);
  const [rejectDialogItem, setRejectDialogItem] =
    useState<ProductSummary | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [deleteItem, setDeleteItem] = useState<ProductSummary | null>(null);

  const { data, isLoading } = useAdminProducts(page, search, filter);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: adminKeys.products(page, search, filter),
    });

  const handleApprove = async (item: ProductSummary) => {
    try {
      await productApi.verify(item.id, "APPROVED");
      toast.success(`"${item.name}" approved`);
      invalidate();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to approve product");
    }
  };

  const handleReject = async () => {
    if (!rejectDialogItem) return;
    try {
      await productApi.verify(
        rejectDialogItem.id,
        "REJECTED",
        rejectNote || undefined,
      );
      toast.success(`"${rejectDialogItem.name}" rejected`);
      setRejectDialogItem(null);
      setRejectNote("");
      invalidate();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to reject product");
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await productApi.remove(deleteItem.id);
      toast.success(`"${deleteItem.name}" deleted`);
      setDeleteItem(null);
      invalidate();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to delete product");
    }
  };

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search products..."
        className="w-60"
        onChange={(e) => debouncedSearch(e.target.value)}
      />

      {/* Filter tabs */}
      <div className="flex gap-1 border-b pb-1">
        {FILTER_TABS.map(({ label, value }) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              setFilter(value);
              setPage(1);
            }}
            className={`px-3 py-1.5 text-sm rounded-t font-medium transition-colors ${
              filter === value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Store</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Verification</TableHead>
              <TableHead>Review</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow
                key={item.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => setDetailItem(item)}
              >
                <TableCell>
                  <img
                    src={item.thumbnail?.url ?? placeholderProduct}
                    alt={item.name}
                    className="h-10 w-10 rounded object-cover"
                  />
                </TableCell>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {item.store?.name ?? `#${item.storeId}`}
                </TableCell>
                <TableCell>{item.price.toFixed(2)} TND</TableCell>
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
                  <VerificationBadge status={item.verificationStatus} />
                </TableCell>
                <TableCell>
                  <ReviewBadge
                    aiReviewed={item.aiReviewed}
                    adminReviewed={item.adminReviewed}
                    aiReviewNote={item.aiReviewNote}
                    verificationStatus={item.verificationStatus}
                  />
                </TableCell>
                <TableCell className="max-w-[160px] truncate text-muted-foreground text-xs">
                  {item.verificationNote ?? "—"}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  {item.verificationStatus !== "APPROVED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-green-600 border-green-600 hover:bg-green-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApprove(item);
                      }}
                    >
                      Approve
                    </Button>
                  )}
                  {item.verificationStatus !== "REJECTED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive hover:bg-destructive/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRejectNote("");
                        setRejectDialogItem(item);
                      }}
                    >
                      Reject
                    </Button>
                  )}
                  {item.verificationStatus === "REJECTED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive hover:bg-destructive/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteItem(item);
                      }}
                    >
                      Delete
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center text-muted-foreground"
                >
                  No products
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
            <DialogDescription>Read-only view of the product.</DialogDescription>
          </DialogHeader>
          {detailItem && (
            <div className="space-y-3 text-sm">
              {detailItem.thumbnail?.url ? (
                <img
                  src={detailItem.thumbnail.url}
                  className="h-24 w-24 rounded object-cover border"
                  alt=""
                />
              ) : (
                <img
                  src={placeholderProduct}
                  className="h-24 w-24 rounded object-cover border"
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
                    Verification
                  </span>
                  <p>
                    <VerificationBadge status={detailItem.verificationStatus} />
                  </p>
                </div>
                {detailItem.verificationNote && (
                  <div className="col-span-2">
                    <span className="font-medium text-muted-foreground">
                      Rejection Note
                    </span>
                    <p className="text-destructive">
                      {detailItem.verificationNote}
                    </p>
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
              <div className="flex gap-2 pt-2">
                {detailItem.verificationStatus !== "APPROVED" && (
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => {
                      handleApprove(detailItem);
                      setDetailItem(null);
                    }}
                  >
                    Approve
                  </Button>
                )}
                {detailItem.verificationStatus !== "REJECTED" && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setRejectNote("");
                      setRejectDialogItem(detailItem);
                      setDetailItem(null);
                    }}
                  >
                    Reject
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog
        open={!!rejectDialogItem}
        onOpenChange={(open) => {
          if (!open) {
            setRejectDialogItem(null);
            setRejectNote("");
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject product</DialogTitle>
            <DialogDescription>
              Optionally provide a reason for rejecting &ldquo;
              {rejectDialogItem?.name}&rdquo;. The seller will see this note.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-note">Rejection note (optional)</Label>
            <Input
              id="reject-note"
              placeholder="e.g. Images are too low quality"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectDialogItem(null);
                setRejectNote("");
              }}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject}>
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleteItem}
        onOpenChange={(open) => {
          if (!open) setDeleteItem(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{deleteItem?.name}&rdquo; and
              all its data. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={handleDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
