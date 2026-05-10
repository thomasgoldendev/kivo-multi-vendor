import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useQueryClient } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import {
  useAllSellerApplications,
  sellerApplicationKeys,
} from "@/hooks/useSellerApplication";
import {
  sellerApplicationApi,
  type SellerApplication,
  type SellerApplicationStatus,
} from "@/api/seller-application.api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TablePagination } from "@/components/ui/table-pagination";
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
import { ExternalLinkIcon, EyeIcon } from "lucide-react";

const FILTER_TABS: {
  label: string;
  value: SellerApplicationStatus | undefined;
}[] = [
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "More Info", value: "MORE_INFO_REQUESTED" },
  { label: "All", value: undefined },
];

const STATUS_BADGE: Record<
  SellerApplicationStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "bg-yellow-100 text-yellow-800 border-yellow-200",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-green-100 text-green-800 border-green-200",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-red-100 text-red-800 border-red-200",
  },
  MORE_INFO_REQUESTED: {
    label: "More Info",
    className: "bg-blue-100 text-blue-800 border-blue-200",
  },
};

export default function SellerApplicationsPanel() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<SellerApplicationStatus | undefined>(
    "PENDING",
  );
  const [detailItem, setDetailItem] = useState<SellerApplication | null>(null);
  const [actionStatus, setActionStatus] =
    useState<SellerApplicationStatus | "">("");
  const [adminNote, setAdminNote] = useState("");
  const [acting, setActing] = useState(false);

  const { data, isLoading } = useAllSellerApplications(
    page,
    filter,
    search || undefined,
  );

  const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    qc.invalidateQueries({
      queryKey: sellerApplicationKeys.all(page, filter, search || undefined),
    });

  const handleAction = async () => {
    if (!detailItem || !actionStatus) return;
    setActing(true);
    try {
      await sellerApplicationApi.updateStatus(
        detailItem.id,
        actionStatus as SellerApplicationStatus,
        adminNote || undefined,
      );
      toast.success("Application updated");
      await invalidate();
      setDetailItem(null);
      setActionStatus("");
      setAdminNote("");
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update application");
    } finally {
      setActing(false);
    }
  };

  const openDetail = (app: SellerApplication) => {
    setDetailItem(app);
    setActionStatus(app.status);
    setAdminNote(app.adminNote ?? "");
  };

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search by name or email..."
        className="w-60"
        onChange={(e) => debouncedSearch(e.target.value)}
      />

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
      ) : !data?.data.length ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No applications found
        </p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Applicant</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.data.map((app) => {
                const badge = STATUS_BADGE[app.status];
                return (
                  <TableRow key={app.id}>
                    <TableCell>
                      <div className="font-medium text-sm">{app.fullName}</div>
                      <div className="text-xs text-muted-foreground">
                        {app.user.email}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs ${badge.className}`}
                      >
                        {badge.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openDetail(app)}
                      >
                        <EyeIcon className="h-4 w-4 mr-1" />
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {data.meta.totalPages > 1 && (
            <TablePagination
              currentPage={page}
              totalPages={data.meta.totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <Dialog
        open={!!detailItem}
        onOpenChange={(o) => {
          if (!o) {
            setDetailItem(null);
            setActionStatus("");
            setAdminNote("");
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Application Review</DialogTitle>
            <DialogDescription>
              Review the details and take action on this seller application.
            </DialogDescription>
          </DialogHeader>

          {detailItem && (
            <div className="space-y-5 py-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                    Full Name
                  </p>
                  <p>{detailItem.fullName}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                    Phone
                  </p>
                  <p>{detailItem.phoneNumber}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                    Address
                  </p>
                  <p>{detailItem.homeAddress}</p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                {detailItem.websiteUrl && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                      Website
                    </p>
                    <a
                      href={detailItem.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-1"
                    >
                      {detailItem.websiteUrl}
                      <ExternalLinkIcon className="h-3 w-3" />
                    </a>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                    Description
                  </p>
                  <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
                    {detailItem.businessDescription}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Documents
                </p>
                <div className="flex gap-3 flex-wrap">
                  <a
                    href={`${apiUrl}${detailItem.idDocumentUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline text-sm"
                  >
                    <ExternalLinkIcon className="h-3 w-3" />
                    National ID / Passport
                  </a>
                  {detailItem.businessLicenseUrl && (
                    <a
                      href={`${apiUrl}${detailItem.businessLicenseUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline text-sm"
                    >
                      <ExternalLinkIcon className="h-3 w-3" />
                      Business License
                    </a>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t">
                <div className="space-y-1.5">
                  <Label>Decision</Label>
                  <Select
                    value={actionStatus}
                    onValueChange={(v) =>
                      setActionStatus(v as SellerApplicationStatus)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="APPROVED">Approve</SelectItem>
                      <SelectItem value="REJECTED">Reject</SelectItem>
                      <SelectItem value="MORE_INFO_REQUESTED">
                        Request More Info
                      </SelectItem>
                      <SelectItem value="PENDING">Keep as Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>
                    Admin Note{" "}
                    <span className="text-muted-foreground font-normal text-xs">
                      (shown to applicant)
                    </span>
                  </Label>
                  <Textarea
                    placeholder="Optional note to the applicant..."
                    rows={3}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailItem(null)}>
              Cancel
            </Button>
            <Button disabled={!actionStatus || acting} onClick={handleAction}>
              {acting ? "Saving…" : "Save Decision"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
