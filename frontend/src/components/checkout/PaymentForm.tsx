import { useState } from "react";
import {
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircleIcon, CreditCardIcon } from "lucide-react";

interface PaymentFormProps {
  /** Human-readable amount shown on the pay button, e.g. "120.00 TND". */
  amountLabel: string;
  /** Where Stripe redirects back to after off-site authentication (e.g. 3-D Secure). */
  returnUrl: string;
  /** Called when payment is accepted without a redirect — clears the cart and advances. */
  onPaid: () => void;
}

export default function PaymentForm({
  amountLabel,
  returnUrl,
  onPaid,
}: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(null);

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      // Stay on the page for cards that don't need extra authentication; only
      // redirect when the payment method actually requires it.
      redirect: "if_required",
    });

    if (confirmError) {
      setError(confirmError.message ?? "Payment failed. Please try again.");
      setSubmitting(false);
      return;
    }

    // No redirect was required. The webhook remains the source of truth for
    // fulfilment, so treat both succeeded and processing as "done here".
    if (
      paymentIntent &&
      (paymentIntent.status === "succeeded" ||
        paymentIntent.status === "processing")
    ) {
      onPaid();
      return;
    }

    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <h2 className="text-lg font-semibold">Payment</h2>
      <PaymentElement />

      {error && (
        <Alert variant="destructive">
          <AlertCircleIcon className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={!stripe || submitting}
      >
        <CreditCardIcon className="mr-2 h-4 w-4" />
        {submitting ? "Processing…" : `Pay ${amountLabel}`}
      </Button>
    </form>
  );
}
