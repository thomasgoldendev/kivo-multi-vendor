import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../src/auth/public.decorator';
import { ROLES_KEY } from '../src/auth/roles.decorator';

/**
 * Drop-in replacement for the production {@link AuthGuard} in controller
 * integration tests. The real guard imports the ESM-only `better-auth` (via
 * `./auth`), which Jest cannot evaluate, so specs register THIS guard as the
 * global `APP_GUARD` instead of the real one.
 *
 * Authentication is simulated with request headers:
 *   - `x-test-user-id` + `x-test-role` identify the caller.
 *   - A request with neither is treated as unauthenticated.
 *
 * It honours the same decorators as production so tests exercise the real
 * deny-by-default wiring:
 *   - `@Public()` routes are allowed with no headers (and no role check).
 *   - `@Roles(...)` routes require a matching `x-test-role`.
 *
 * Missing auth or a role mismatch returns `false`, which Nest renders as a
 * `403` — matching the status the previous per-spec stubs produced.
 */
@Injectable()
export class TestAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: { id: string; role: string };
    }>();
    const role = req.headers['x-test-role'];
    const userId = req.headers['x-test-user-id'];
    if (!role || !userId) {
      return false;
    }

    req.user = { id: userId, role };

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !requiredRoles.includes(role)
    ) {
      return false;
    }

    return true;
  }
}
