/**
 * Unit tests for AuthGuard.
 *
 * The real guard transitively imports `better-auth` (ESM-only) via `./auth`,
 * which Jest cannot evaluate, so `./auth` and `better-auth/node` are mocked at
 * the module level. We exercise the guard's decision logic directly with a
 * fake ExecutionContext and a fake Reflector.
 */
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY, Public } from './public.decorator';
import { ROLES_KEY } from './roles.decorator';

const getSession = jest.fn();
jest.mock('./auth', () => ({
  auth: {
    api: { getSession: (...args: unknown[]): unknown => getSession(...args) },
  },
}));
jest.mock('better-auth/node', () => ({
  fromNodeHeaders: (headers: unknown) => headers,
}));

/* eslint-disable @typescript-eslint/no-require-imports */
const { AuthGuard } = require('./auth.guard') as typeof import('./auth.guard');
/* eslint-enable @typescript-eslint/no-require-imports */

function makeReflector(values: Record<string, unknown>): Reflector {
  return {
    getAllAndOverride: jest.fn((key: string) => values[key]),
  } as unknown as Reflector;
}

function makeContext(headers: Record<string, unknown> = {}): ExecutionContext {
  const req = { headers } as {
    headers: Record<string, unknown>;
    user?: unknown;
    session?: unknown;
  };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => function handler() {},
    getClass: () => class TestClass {},
  } as unknown as ExecutionContext;
}

describe('AuthGuard', () => {
  beforeEach(() => {
    getSession.mockReset();
  });

  it('authorises a @Public route without looking up a session', async () => {
    const reflector = makeReflector({ [IS_PUBLIC_KEY]: true });
    const guard = new AuthGuard(reflector);

    await expect(guard.canActivate(makeContext())).resolves.toBe(true);
    expect(getSession).not.toHaveBeenCalled();
  });

  it('Public() marks a handler as public so the Reflector can read it', () => {
    class Demo {
      @Public()
      handler() {}
    }
    const reflector = new Reflector();
    // Passing the method as a metadata target, not invoking it.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(reflector.get(IS_PUBLIC_KEY, Demo.prototype.handler)).toBe(true);
  });

  it('rejects a non-public route when there is no session', async () => {
    getSession.mockResolvedValueOnce(null);
    const guard = new AuthGuard(makeReflector({}));

    await expect(guard.canActivate(makeContext())).rejects.toThrow(
      'Not authenticated',
    );
  });

  it('rejects a banned user even with a valid session', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: 'u1', role: 'CUSTOMER', isBanned: true },
      session: { id: 's1' },
    });
    const guard = new AuthGuard(makeReflector({}));

    await expect(guard.canActivate(makeContext())).rejects.toThrow('banned');
  });

  it('rejects an authenticated user whose role is not in @Roles with 403', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: 'u1', role: 'CUSTOMER' },
      session: { id: 's1' },
    });
    const guard = new AuthGuard(makeReflector({ [ROLES_KEY]: ['ADMIN'] }));

    // Authenticated-but-not-allowed is a 403, distinct from the 401 returned
    // when there is no session at all.
    await expect(guard.canActivate(makeContext())).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('authorises any authenticated user when no role is required', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: 'u1', role: 'CUSTOMER' },
      session: { id: 's1' },
    });
    const guard = new AuthGuard(makeReflector({}));

    await expect(guard.canActivate(makeContext())).resolves.toBe(true);
  });

  it('authorises and attaches the user when the required role matches', async () => {
    const sessionUser = { id: 'u1', role: 'ADMIN' };
    getSession.mockResolvedValueOnce({
      user: sessionUser,
      session: { id: 's1' },
    });
    const guard = new AuthGuard(makeReflector({ [ROLES_KEY]: ['ADMIN'] }));
    const context = makeContext();

    await expect(guard.canActivate(context)).resolves.toBe(true);
    const req = context.switchToHttp().getRequest<{ user?: unknown }>();
    expect(req.user).toEqual(sessionUser);
  });
});
