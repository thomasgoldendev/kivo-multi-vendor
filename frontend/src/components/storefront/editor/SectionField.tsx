import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import PremiumBadge from "./PremiumBadge";

interface Props {
  label: string;
  hint?: string;
  htmlFor?: string;
  /** When true, show a Premium badge next to the label. */
  premium?: boolean;
  children: ReactNode;
}

/** Compact label + control row used by every section form. */
export default function SectionField({
  label,
  hint,
  htmlFor,
  premium,
  children,
}: Props) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label htmlFor={htmlFor} className="text-xs font-medium">
          {label}
        </Label>
        <PremiumBadge show={premium} />
      </div>
      {children}
      {hint && (
        <p className="text-[11px] text-muted-foreground leading-tight">{hint}</p>
      )}
    </div>
  );
}
