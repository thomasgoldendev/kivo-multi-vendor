import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { badgeToneClass, type BadgeSpec } from "@/lib/status-badge";

/** An outline badge coloured by its semantic tone (theme-aware: light + dark). */
export function StatusBadge({
  spec,
  className,
}: {
  spec: BadgeSpec;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("text-xs", badgeToneClass(spec.tone), className)}
    >
      {spec.label}
    </Badge>
  );
}
