import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from './auth';
import { ROLES_KEY } from './roles.decorator';
import { IS_PUBLIC_KEY } from './public.decorator';
import type { AuthUser, RequestWithUser } from 'src/common/auth-user';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Public routes opt out of authentication entirely. Checked first so a
    // @Public route never triggers a session lookup.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!session) {
      throw new UnauthorizedException('Not authenticated');
    }

    const user = session.user as AuthUser;

    if (user.isBanned) {
      throw new UnauthorizedException(
        'Your account has been banned. Please contact support.',
      );
    }

    request.user = user;
    request.session = session.session;

    // Check role-based access if @Roles() decorator is present
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredRoles && requiredRoles.length > 0) {
      const userRole = user.role ?? '';
      if (!requiredRoles.includes(userRole)) {
        // Authenticated but not allowed: 403, not 401. (401 is reserved for
        // "no valid session", which the frontend treats as "redirect to login".)
        throw new ForbiddenException('Insufficient permissions');
      }
    }

    return true;
  }
}
