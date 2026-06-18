/**
 * Full-application smoke test for the deny-by-default global guard.
 *
 * Unlike the per-controller specs, this boots the whole AppModule over HTTP so
 * the REAL global AuthGuard wiring runs: APP_GUARD ordering, the @Public
 * short-circuit, and @Roles enforcement. The session boundary (`better-auth`,
 * ESM-only) and the database are stubbed so no live backend is required.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';

// Control what the guard sees as the current session.
const getSession = jest.fn();
jest.mock('./auth/auth', () => ({
  auth: {
    api: { getSession: (...args: unknown[]): unknown => getSession(...args) },
  },
}));
jest.mock('better-auth/node', () => ({
  toNodeHandler: () => (_req: unknown, res: { end: () => void }) => res.end(),
  fromNodeHeaders: (headers: unknown) => headers,
}));

import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import { OrderService } from './order/order.service';

describe('Global AuthGuard wiring (full app)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;

  const orderMock = {
    findMyOrders: jest.fn().mockResolvedValue({ data: [], meta: {} }),
    findAllPaginated: jest.fn().mockResolvedValue({ data: [], meta: {} }),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      // No real database: PrismaService.onModuleInit() connects and seeds.
      .overrideProvider(PrismaService)
      .useValue({})
      // Keep the protected-route handlers from touching Prisma once the guard
      // lets them through.
      .overrideProvider(OrderService)
      .useValue(orderMock)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    getSession.mockReset();
  });

  it('allows a @Public route with no session', async () => {
    await request(http()).get('/').expect(200);
    expect(getSession).not.toHaveBeenCalled();
  });

  it('rejects a protected route when there is no session', async () => {
    getSession.mockResolvedValue(null);
    await request(http()).get('/order/my').expect(401);
  });

  it('allows a protected route for an authenticated user', async () => {
    getSession.mockResolvedValue({
      user: { id: 'u1', role: 'CUSTOMER' },
      session: { id: 's1' },
    });
    await request(http()).get('/order/my').expect(200);
  });

  it('rejects an @Roles(ADMIN) route for a non-admin with 403', async () => {
    getSession.mockResolvedValue({
      user: { id: 'u1', role: 'CUSTOMER' },
      session: { id: 's1' },
    });
    await request(http()).get('/order').expect(403);
  });

  it('allows an @Roles(ADMIN) route for an admin', async () => {
    getSession.mockResolvedValue({
      user: { id: 'admin-1', role: 'ADMIN' },
      session: { id: 's1' },
    });
    await request(http()).get('/order').expect(200);
  });
});
