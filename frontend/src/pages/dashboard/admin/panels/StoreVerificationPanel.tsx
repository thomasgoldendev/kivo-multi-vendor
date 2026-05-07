import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { storeApi, type StoreSummary } from "@/api/store.api";
import type { StoreStatus } from "@/types";
import { useAdminStores, adminKeys } from "@/hooks/useAdminDashboard";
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

function ReviewBadge({
  aiReviewed,
  adminReviewed,
  aiReviewNote,
  currentStatus,
}: {
  aiReviewed: boolean;
  adminReviewed: boolean;
  aiReviewNote?: string | null;
  currentStatus?: string;
}) {
  if (adminReviewed) {
    const isApproved = currentStatus === 'ACTIVE';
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
    const isApproved = currentStatus === 'ACTIVE';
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

const FILTER_TABS: { label: string; value: StoreStatus | undefined }[] = [
  { label: "Pending", value: "PENDING" },
  { label: "Active", value: "ACTIVE" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "All", value: undefined },
];

const STATUS_VARIANT: Record<
  StoreStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  ACTIVE: "default",
  PENDING: "secondary",
  SUSPENDED: "destructive",
  REJECTED: "destructive",
};

export default function StoreVerificationPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StoreStatus | undefined>("PENDING");
  const [detailItem, setDetailItem] = useState<StoreSummary | null>(null);
  const [rejectDialogItem, setRejectDialogItem] = useState<StoreSummary | null>(
    null,
  );
  const [rejectNote, setRejectNote] = useState("");
  const [suspendDialogItem, setSuspendDialogItem] = useState<StoreSummary | null>(null);
  const [suspendNote, setSuspendNote] = useState("");
  const [deleteItem, setDeleteItem] = useState<StoreSummary | null>(null);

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

  const handleApprove = async (item: StoreSummary) => {
    try {
      await storeApi.changeStatus(item.id, {
        status: "ACTIVE",
        title: "Store approved",
        description: "Your store has been reviewed and approved.",
        reason: "STORE_ACTIVATION",
      });
      toast.success(`"${item.name}" approved`);
      invalidate();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to approve store");
    }
  };

  const handleReject = async () => {
    if (!rejectDialogItem) return;
    try {
      await storeApi.changeStatus(rejectDialogItem.id, {
        status: "REJECTED",
        title: "Store rejected",
        description: rejectNote || "Your store did not meet our requirements.",
        reason: "VIOLATION_OF_TERMS",
      });
      toast.success(`"${rejectDialogItem.name}" rejected`);
      setRejectDialogItem(null);
      setRejectNote("");
      invalidate();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to reject store");
    }
  };

  const handleSuspend = async () => {
    if (!suspendDialogItem) return;
    try {
      await storeApi.changeStatus(suspendDialogItem.id, {
        status: "SUSPENDED",
        title: "Store suspended",
        description: suspendNote || "Your store has been suspended by an administrator.",
        reason: "VIOLATION_OF_TERMS",
      });
      toast.success(`"${suspendDialogItem.name}" suspended`);
      setSuspendDialogItem(null);
      setSuspendNote("");
      invalidate();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to suspend store");
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await storeApi.remove(deleteItem.id);
      toast.success(`"${deleteItem.name}" deleted`);
      setDeleteItem(null);
      invalidate();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to delete store");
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
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => setDetailItem(item)}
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
                  <Badge variant={STATUS_VARIANT[item.currentStatus]}>
                    {item.currentStatus}
                  </Badge>
                </TableCell>
                <TableCell>
                  <ReviewBadge
                    aiReviewed={item.aiReviewed}
                    adminReviewed={item.adminReviewed}
                    aiReviewNote={item.aiReviewNote}
                    currentStatus={item.currentStatus}
                  />
                </TableCell>
                <TableCell>{item._count?.products ?? 0}</TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(item.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  {item.currentStatus !== "ACTIVE" && (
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
                  {item.currentStatus === "ACTIVE" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-orange-600 border-orange-400 hover:bg-orange-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSuspendNote("");
                        setSuspendDialogItem(item);
                      }}
                    >
                      Suspend
                    </Button>
                  )}
                  {item.currentStatus !== "REJECTED" && (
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
                  {item.currentStatus === "REJECTED" && (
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
                  colSpan={7}
                  className="text-center text-muted-foreground"
                >
                  No stores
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
          if (!open) setDetailItem(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Store Details</DialogTitle>
            <DialogDescription>Read-only view of the store.</DialogDescription>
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
                  <p>
                    <Badge variant={STATUS_VARIANT[detailItem.currentStatus]}>
                      {detailItem.currentStatus}
                    </Badge>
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
              <div className="flex gap-2 pt-2">
                {detailItem.currentStatus !== "ACTIVE" && (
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
                {detailItem.currentStatus === "ACTIVE" && (
                  <Button
                    size="sm"
                    className="bg-orange-500 hover:bg-orange-600 text-white"
                    onClick={() => {
                      setSuspendNote("");
                      setSuspendDialogItem(detailItem);
                      setDetailItem(null);
                    }}
                  >
                    Suspend
                  </Button>
                )}
                {detailItem.currentStatus !== "REJECTED" && (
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
            <DialogTitle>Reject store</DialogTitle>
            <DialogDescription>
              Optionally provide a reason for rejecting &ldquo;
              {rejectDialogItem?.name}&rdquo;. The owner will see this note.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="store-reject-note">Rejection note (optional)</Label>
            <Input
              id="store-reject-note"
              placeholder="e.g. Incomplete store information"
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

      {/* Suspend dialog */}
      <Dialog
        open={!!suspendDialogItem}
        onOpenChange={(open) => {
          if (!open) {
            setSuspendDialogItem(null);
            setSuspendNote("");
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Suspend store</DialogTitle>
            <DialogDescription>
              Optionally provide a reason for suspending &ldquo;
              {suspendDialogItem?.name}&rdquo;. The owner will see this note.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="store-suspend-note">Suspension note (optional)</Label>
            <Input
              id="store-suspend-note"
              placeholder="e.g. Reported for fraudulent activity"
              value={suspendNote}
              onChange={(e) => setSuspendNote(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSuspendDialogItem(null);
                setSuspendNote("");
              }}
            >
              Cancel
            </Button>
            <Button
              className="bg-orange-500 hover:bg-orange-600 text-white"
              onClick={handleSuspend}
            >
              Suspend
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
            <AlertDialogTitle>Delete store?</AlertDialogTitle>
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
