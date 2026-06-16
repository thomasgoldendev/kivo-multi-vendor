import { api } from "@/lib/axios";
import type { CreateOrderInput } from "./order.api";

/**
 * Checkout payload — the same shipping address and items as placing an order.
 * The server prices everything, creates the pending order(s), and opens the
 * PaymentIntent whose client secret it returns.
 */
export type CreateCheckoutInput = CreateOrderInput;

export interface CheckoutResponse {
  /** Stripe PaymentIntent client secret used to confirm payment on the client. */
  clientSecret: string;
  /** Ids of the pending orders this payment covers (one per store). */
  orderIds: number[];
}

export const paymentApi = {
  createCheckout: (data: CreateCheckoutInput) =>
    api
      .post<CheckoutResponse>("/payments/checkout", data)
      .then((r) => r.data),
};
