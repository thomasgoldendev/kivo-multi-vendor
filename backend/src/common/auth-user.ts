import type { Request } from 'express';

/**
 * The authenticated principal attached to the request by {@link AuthGuard}.
 * Better-Auth's inferred session user does not surface the custom `role` and
 * `isBanned` fields, so they are declared here for type-safe access.
 */
export interface AuthUser {
  id: string;
  role?: string;
  isBanned?: boolean;
}

/** Express request augmented with the authenticated user and session. */
export type RequestWithUser = Request & {
  user?: AuthUser;
  session?: unknown;
};
