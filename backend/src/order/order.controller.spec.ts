/**
 * Controller-level integration tests for the Orders HTTP layer.
 *
 * The OrderController is mostly thin pass-through, so these tests focus
 * on:
 *   – CreateOrderDto validation (addressing fields are mandatory)
 *   – the @Get('my') and @Get('dashboard') guard + role-scoping wiring
 *   – propagating service-thrown HTTP exceptions
 */
import {
  ExecutionContext,
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';

jest.mock('../auth/auth.guard', () => ({
  AuthGuard: class {
    canActivate(ctx: ExecutionContext) {
      const req = ctx.switchToHttp().getRequest<{
        headers: Record<string, string | undefined>;
        user?: { id: string; role: string };
      }>();
      const role = req.headers['x-test-role'];
      const userId = req.headers['x-test-user-id'];
      if (!role || !userId) return false;
      req.user = { id: userId, role };
      return true;
    }
  },
}));

/* eslint-disable @typescript-eslint/no-require-imports */
const { OrderController } =
  require('./order.controller') as typeof import('./order.controller');
const { OrderService } =
  require('./order.service') as typeof import('./order.service');
/* eslint-enable @typescript-eslint/no-require-imports */

interface ServiceMock {
  create: jest.Mock;
  findAllPaginated: jest.Mock;
  findMyOrders: jest.Mock;
  findOne: jest.Mock;
  findOneForUser: jest.Mock;
  update: jest.Mock;
  remove: jest.Mock;
}

describe('OrderController (integration, mocked Prisma)', () => {
  let app: INestApplication;
  let svc: ServiceMock;
  const http = (): Server => app.getHttpServer() as Server;

  beforeAll(async () => {
    svc = {
      create: jest.fn(),
      findAllPaginated: jest.fn(),
      findMyOrders: jest.fn(),
      findOne: jest.fn(),
      findOneForUser: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [{ provide: OrderService, useValue: svc }],
    }).compile();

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
    (Object.values(svc) as jest.Mock[]).forEach((fn) => fn.mockReset());
  });

  describe('POST /order', () => {
    const validBody = {
      city: 'Tunis',
      state: 'Tunis',
      country: 'Tunisia',
      zipCode: '1000',
      streetAddress: '12 Avenue Habib Bourguiba',
      userId: 'u1',
      storeId: 1,
      totalAmount: 49.99,
    };

    it('rejects an order missing a required address field with 400', async () => {
      const { streetAddress: _omitted, ...partial } = validBody;
      void _omitted;
      await request(http()).post('/order').send(partial).expect(400);
    });

    it('rejects a non-numeric totalAmount with 400', async () => {
      await request(http())
        .post('/order')
        .send({ ...validBody, totalAmount: 'fifty' })
        .expect(400);
    });

    it('accepts a fully valid body and forwards it to the service', async () => {
      svc.create.mockResolvedValueOnce({ id: 1, ...validBody });

      const res = await request(http())
        .post('/order')
        .send(validBody)
        .expect(201);

      const body = res.body as { id: number };
      expect(body.id).toBe(1);
      const calls = svc.create.mock.calls as Array<[typeof validBody]>;
      expect(calls[0][0]).toMatchObject(validBody);
    });

    it('strips an unknown field via the whitelist option (does not 400 if forbidNonWhitelisted bites first)', async () => {
      await request(http())
        .post('/order')
        .send({ ...validBody, evil: 'value' })
        .expect(400);
    });
  });

  describe('GET /order/my', () => {
    it('returns 403 when no auth headers are present', async () => {
      await request(http()).get('/order/my').expect(403);
    });

    it('passes the authenticated user id through to findMyOrders', async () => {
      svc.findMyOrders.mockResolvedValueOnce({
        data: [],
        meta: { total: 0, page: 1, limit: 5, totalPages: 0 },
      });

      await request(http())
        .get('/order/my?page=1&limit=5')
        .set('x-test-user-id', 'u-buyer')
        .set('x-test-role', 'CUSTOMER')
        .expect(200);

      const calls = svc.findMyOrders.mock.calls as Array<[string, unknown]>;
      expect(calls[0][0]).toBe('u-buyer');
    });
  });

  describe('GET /order/dashboard', () => {
    it('scopes to userId for SELLER, drops for ADMIN', async () => {
      svc.findAllPaginated.mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
      });

      await request(http())
        .get('/order/dashboard')
        .set('x-test-user-id', 'u-seller')
        .set('x-test-role', 'SELLER')
        .expect(200);
      await request(http())
        .get('/order/dashboard')
        .set('x-test-user-id', 'u-admin')
        .set('x-test-role', 'ADMIN')
        .expect(200);

      const calls = svc.findAllPaginated.mock.calls as Array<
        [unknown, string | undefined]
      >;
      expect(calls[0][1]).toBe('u-seller');
      expect(calls[1][1]).toBeUndefined();
    });
  });

  describe('GET /order/:id', () => {
    it('returns 403 when no auth headers are present', async () => {
      await request(http()).get('/order/7').expect(403);
    });

    it('propagates NotFoundException as 404', async () => {
      svc.findOneForUser.mockRejectedValueOnce(new NotFoundException('nope'));
      await request(http())
        .get('/order/9999')
        .set('x-test-user-id', 'u-admin')
        .set('x-test-role', 'ADMIN')
        .expect(404);
    });

    it('parses the :id param and forwards the authenticated user', async () => {
      svc.findOneForUser.mockResolvedValueOnce({ id: 7 });
      await request(http())
        .get('/order/7')
        .set('x-test-user-id', 'u-admin')
        .set('x-test-role', 'ADMIN')
        .expect(200);
      const calls = svc.findOneForUser.mock.calls as Array<
        [number, { id: string; role: string }]
      >;
      expect(calls[0][0]).toBe(7);
      expect(calls[0][1]).toEqual({ id: 'u-admin', role: 'ADMIN' });
    });
  });

  describe('PATCH /order/:id', () => {
    it('returns 403 when no auth headers are present', async () => {
      await request(http())
        .patch('/order/1')
        .send({ status: 'SHIPPED' })
        .expect(403);
    });

    it('forwards the dto and authenticated user to update()', async () => {
      svc.update.mockResolvedValueOnce({ id: 1, status: 'SHIPPED' });

      await request(http())
        .patch('/order/1')
        .set('x-test-user-id', 'u-seller')
        .set('x-test-role', 'SELLER')
        .send({ status: 'SHIPPED' })
        .expect(200);

      const calls = svc.update.mock.calls as Array<
        [number, { status: string }, { id: string; role: string }]
      >;
      expect(calls[0][0]).toBe(1);
      expect(calls[0][1].status).toBe('SHIPPED');
      expect(calls[0][2]).toEqual({ id: 'u-seller', role: 'SELLER' });
    });
  });
});
