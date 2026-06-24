import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface SaleActiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discount: number;
  label: string;
  storeName: string | null;
  endsAt: string;
}

/**
 * Confirmation shown after a store-wide sale is activated, so the seller gets
 * an unmissable "your sale is live now" acknowledgement (beyond the toast).
 */
export default function SaleActiveDialog({
  open,
  onOpenChange,
  discount,
  label,
  storeName,
  endsAt,
}: SaleActiveDialogProps) {
  const saleName = label.trim() || "Your sale";
  const where = storeName ? ` in ${storeName}` : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sale is live</DialogTitle>
          <DialogDescription>
            {saleName} is now active — {discount}% off all products{where}.
          </DialogDescription>
        </DialogHeader>
        {endsAt && (
          <p className="text-sm text-muted-foreground">
            Runs until {new Date(endsAt).toLocaleString()}.
          </p>
        )}
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
