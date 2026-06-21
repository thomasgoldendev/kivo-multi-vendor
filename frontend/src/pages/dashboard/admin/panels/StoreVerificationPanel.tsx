import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useQueryClient } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { storeApi, type StoreSummary } from "@/api/store.api";
import type { StoreStatus, StoreStatusReason } from "@/types";
import { useAdminStores, adminKeys } from "@/hooks/useAdminDashboard";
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
import { StatusBadge } from "@/components/StatusBadge";
import { ReviewBadge } from "@/components/ReviewBadge";
import { STORE_STATUS_BADGE } from "@/lib/status-badge";
import { EyeIcon } from "lucide-react";

const FILTER_TABS: { label: string; value: StoreStatus | undefined }[] = [
  { label: "Pending", value: "PENDING" },
  { label: "Active", value: "ACTIVE" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "All", value: undefined },
];

export default function StoreVerificationPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StoreStatus | undefined>("PENDING");
  const [detailItem, setDetailItem] = useState<StoreSummary | null>(null);
  const [actionStatus, setActionStatus] = useState<StoreStatus | "">("");
  const [actionNote, setActionNote] = useState("");
  const [acting, setActing] = useState(false);

  const { data, isLoading } = useAdminStores(page, search, filter);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: adminKeys.stores(page, search, filter),
    });

  const openDetail = (item: StoreSummary) => {
    setDetailItem(item);
    setActionStatus(item.currentStatus);
    setActionNote("");
  };

  const handleAction = async () => {
    if (!detailItem || !actionStatus) return;
    setActing(true);
    try {
      const statusLabel: Record<StoreStatus, string> = {
        ACTIVE: "Store approved",
        REJECTED: "Store rejected",
        SUSPENDED: "Store suspended",
        PENDING: "Store set to pending",
      };
      const descriptionLabel: Record<StoreStatus, string> = {
        ACTIVE: "Your store has been reviewed and approved.",
        REJECTED: actionNote || "Your store did not meet our requirements.",
        SUSPENDED: actionNote || "Your store has been suspended by an administrator.",
        PENDING: "Your store is under review.",
      };
      const reasonMap: Record<StoreStatus, StoreStatusReason> = {
        ACTIVE: "STORE_ACTIVATION",
        REJECTED: "VIOLATION_OF_TERMS",
        SUSPENDED: "VIOLATION_OF_TERMS",
        PENDING: "STORE_ACTIVATION",
      };
      await storeApi.changeStatus(detailItem.id, {
        status: actionStatus as StoreStatus,
        title: statusLabel[actionStatus as StoreStatus],
        description: descriptionLabel[actionStatus as StoreStatus],
        reason: reasonMap[actionStatus as StoreStatus],
      });
      toast.success(`"${detailItem.name}" updated`);
      await invalidate();
      setDetailItem(null);
      setActionStatus("");
      setActionNote("");
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update store");
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search stores..."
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
              <TableHead>Logo</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Review</TableHead>
              <TableHead>Products</TableHead>
              <TableHead>Created</TableHead>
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
                  {item.logoUrl ? (
                    <img
                      src={item.logoUrl}
                      alt={item.name}
                      className="h-10 w-10 rounded object-cover"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">
                      N/A
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell>
                  <StatusBadge spec={STORE_STATUS_BADGE[item.currentStatus]} />
                </TableCell>
                <TableCell>
                  <ReviewBadge
                    aiReviewed={item.aiReviewed}
                    adminReviewed={item.adminReviewed}
                    note={item.aiReviewNote}
                    approved={item.currentStatus === "ACTIVE"}
                  />
                </TableCell>
                <TableCell>{item._count?.products ?? 0}</TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(item.createdAt).toLocaleDateString()}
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
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No stores match this filter. Submitted stores awaiting review
                  appear here.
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

      {/* Store Detail Dialog */}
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
            <DialogTitle>Store Review</DialogTitle>
            <DialogDescription>Review the store and set a decision.</DialogDescription>
          </DialogHeader>
          {detailItem && (
            <div className="space-y-3 text-sm">
              {detailItem.logoUrl && (
                <img
                  src={detailItem.logoUrl}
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
                  <p className="mt-1">
                    <StatusBadge
                      spec={STORE_STATUS_BADGE[detailItem.currentStatus]}
                    />
                  </p>
                </div>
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
                    Products
                  </span>
                  <p>{detailItem._count?.products ?? 0}</p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    Created
                  </span>
                  <p>
                    {new Date(detailItem.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="space-y-3 pt-2 border-t">
                <div className="space-y-1">
                  <Label>Decision</Label>
                  <Select
                    value={actionStatus}
                    onValueChange={(v) => setActionStatus(v as StoreStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select decision" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Approve</SelectItem>
                      <SelectItem value="REJECTED">Reject</SelectItem>
                      <SelectItem value="SUSPENDED">Suspend</SelectItem>
                      <SelectItem value="PENDING">Set Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Note (optional)</Label>
                  <Textarea
                    placeholder="e.g. Incomplete store information"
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
