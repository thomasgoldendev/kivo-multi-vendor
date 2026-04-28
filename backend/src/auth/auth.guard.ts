import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from './auth';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!session) {
      throw new UnauthorizedException('Not authenticated');
    }

    if ((session.user as any).isBanned) {
      throw new UnauthorizedException(
        'Your account has been banned. Please contact support.',
      );
    }

    request.user = session.user;
    request.session = session.session;

    // Check role-based access if @Roles() decorator is present
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredRoles && requiredRoles.length > 0) {
      const userRole = (session.user as any).role ?? '';
      if (!requiredRoles.includes(userRole)) {
        throw new UnauthorizedException('Insufficient permissions');
      }
    }

    return true;
  }
}
