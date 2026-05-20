import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

interface Props {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}

/** Compact label + control row used by every section form. */
export default function SectionField({ label, hint, htmlFor, children }: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-medium">
        {label}
      </Label>
      {children}
      {hint && (
        <p className="text-[11px] text-muted-foreground leading-tight">{hint}</p>
      )}
    </div>
  );
}
