import { loadStripe, type Stripe } from "@stripe/stripe-js";

/**
 * Loads Stripe.js once for the whole app. Only the publishable key is exposed to
 * the client — the secret key never leaves the backend. If the key is missing
 * (e.g. local dev without Stripe configured) this resolves to null so the
 * checkout page can show a clear message instead of crashing.
 */
const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as
  | string
  | undefined;

export const stripePromise: Promise<Stripe | null> | null = publishableKey
  ? loadStripe(publishableKey)
  : null;
