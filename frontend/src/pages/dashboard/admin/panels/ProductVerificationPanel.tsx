import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useQueryClient } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { productApi, type ProductSummary } from "@/api/product.api";
import type { VerificationStatus } from "@/types";
import { placeholderProduct } from "@/constants/placeholders";
import { useAdminProducts, adminKeys } from "@/hooks/useAdminDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TablePagination } from "@/components/ui/table-pagination";
import { Badge } from "@/components/ui/badge";
import { EyeIcon } from "lucide-react";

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
            ? 'text-green-700 bg-green-50 border-green-200 dark:text-green-300 dark:bg-green-950/40 dark:border-green-900'
            : 'text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/40 dark:border-red-900'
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
            ? 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/40 dark:border-blue-900'
            : 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-900'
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
  const [actionStatus, setActionStatus] = useState<VerificationStatus | "">("");
  const [actionNote, setActionNote] = useState("");
  const [acting, setActing] = useState(false);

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

  const openDetail = (item: ProductSummary) => {
    setDetailItem(item);
    setActionStatus(item.verificationStatus);
    setActionNote(item.verificationNote ?? "");
  };

  const handleAction = async () => {
    if (!detailItem || !actionStatus) return;
    setActing(true);
    try {
      await productApi.verify(
        detailItem.id,
        actionStatus as VerificationStatus,
        actionNote || undefined,
      );
      toast.success(`"${detailItem.name}" updated`);
      await invalidate();
      setDetailItem(null);
      setActionStatus("");
      setActionNote("");
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update product");
    } finally {
      setActing(false);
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
              <TableHead>Review</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow
                key={item.id}
                className="hover:bg-muted/50"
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
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openDetail(item)}
                  >
                    <EyeIcon className="h-4 w-4 mr-1" />
                    Review
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={7}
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
          if (!open) {
            setDetailItem(null);
            setActionStatus("");
            setActionNote("");
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Product Review</DialogTitle>
            <DialogDescription>Review the product and set a decision.</DialogDescription>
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
              <div className="space-y-3 pt-2 border-t">
                <div className="space-y-1">
                  <Label>Decision</Label>
                  <Select
                    value={actionStatus}
                    onValueChange={(v) => setActionStatus(v as VerificationStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select decision" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="APPROVED">Approve</SelectItem>
                      <SelectItem value="REJECTED">Reject</SelectItem>
                      <SelectItem value="PENDING">Set Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Note (optional)</Label>
                  <Textarea
                    placeholder="e.g. Images are too low quality"
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDetailItem(null);
                setActionStatus("");
                setActionNote("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleAction} disabled={!actionStatus || acting}>
              {acting ? "Saving..." : "Save Decision"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
