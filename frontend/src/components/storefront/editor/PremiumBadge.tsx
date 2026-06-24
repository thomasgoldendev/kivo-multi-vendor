import { Lock } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface Props {
  /** When true, render the badge. When false, render nothing. */
  show?: boolean;
  /** Tooltip copy. Defaults to a generic upgrade prompt. */
  hint?: string;
}

/**
 * Small lock chip placed next to a SectionField label. Clicking it opens the
 * upgrade page in a new tab so the seller can subscribe without losing their
 * in-progress edits. Used by every section form via SectionField, so the
 * premium boundary routes to upgrade consistently across the editor.
 */
export default function PremiumBadge({
  show = true,
  hint = "Premium feature — upgrade to unlock.",
}: Props) {
  if (!show) return null;
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            to="/upgrade"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Premium feature — upgrade to unlock"
            className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200 transition-colors hover:bg-amber-100 hover:text-amber-800"
          >
            <Lock className="h-2.5 w-2.5" />
            Premium
          </Link>
        </TooltipTrigger>
        <TooltipContent className="max-w-48 text-xs">{hint}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
