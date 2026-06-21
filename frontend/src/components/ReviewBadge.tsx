import { CheckIcon, TriangleAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { badgeToneClass } from "@/lib/status-badge";

interface ReviewBadgeProps {
  aiReviewed: boolean;
  adminReviewed: boolean;
  /** Whether the item's current status counts as approved (product APPROVED / store ACTIVE). */
  approved: boolean;
  /** Reviewer note, shown on hover. */
  note?: string | null;
  className?: string;
}

/**
 * Moderation badge for the admin panels: shows who last reviewed an item
 * (admin takes precedence over AI) and whether it was approved or flagged.
 * Renders an em dash when the item has not been reviewed at all.
 */
export function ReviewBadge({
  aiReviewed,
  adminReviewed,
  approved,
  note,
  className,
}: ReviewBadgeProps) {
  const reviewer = adminReviewed ? "admin" : aiReviewed ? "ai" : null;
  if (!reviewer) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  const tone =
    reviewer === "admin"
      ? approved
        ? "success"
        : "danger"
      : approved
        ? "info"
        : "warning";
  const label = `${reviewer === "admin" ? "Admin" : "AI"} ${approved ? "Approved" : "Flagged"}`;
  const Icon = approved ? CheckIcon : TriangleAlertIcon;

  return (
    <Badge
      variant="outline"
      title={note ?? undefined}
      className={cn("cursor-help text-xs", badgeToneClass(tone), className)}
    >
      <Icon aria-hidden="true" />
      {label}
    </Badge>
  );
}
