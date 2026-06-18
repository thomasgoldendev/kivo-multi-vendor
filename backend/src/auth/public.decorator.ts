import { SetMetadata } from '@nestjs/common';

/** Metadata key marking a route (or controller) as publicly accessible. */
export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route or controller as public, exempting it from the global
 * {@link AuthGuard}. Use sparingly — every public route widens the
 * unauthenticated attack surface, so the default for any new route is
 * authenticated.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
