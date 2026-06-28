/**
 * Controller-level integration tests for the Products HTTP layer.
 *
 * These tests boot a real Nest application around `ProductController`,
 * routing real HTTP through the global `ValidationPipe` and `@UseGuards`
 * decorators. `ProductService` is replaced with an in-memory mock so we
 * can assert on argument shape and return canned responses without
 * touching MariaDB.
 *
 * AuthGuard and ApiKeyGuard are stubbed at the module level because the
 * real AuthGuard transitively imports `better-auth`, an ESM-only package
 * that Jest cannot evaluate.
 */
import {
  ExecutionContext,
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';

// ── Guard stub (must run before controller import) ──────────────────────────
// Only ApiKeyGuard is stubbed here; authentication is exercised through the
// real deny-by-default wiring via TestAuthGuard registered as APP_GUARD below.
jest.mock('../common/guards/api-key.guard', () => ({
  ApiKeyGuard: class {
    canActivate(ctx: ExecutionContext) {
      const req = ctx.switchToHttp().getRequest<{
        headers: Record<string, string | undefined>;
      }>();
      return req.headers['x-api-key'] === 'test-secret';
    }
  },
}));

// Imports that touch the mocked modules must come after jest.mock above.
/* eslint-disable @typescript-eslint/no-require-imports */
const { ProductController } =
  require('./product.controller') as typeof import('./product.controller');
const { ProductService } =
  require('./product.service') as typeof import('./product.service');
/* eslint-enable @typescript-eslint/no-require-imports */

interface ServiceMock {
  create: jest.Mock;
  findAllPaginated: jest.Mock;
  findOne: jest.Mock;
  search: jest.Mock;
  verify: jest.Mock;
  setBanned: jest.Mock;
  aiReview: jest.Mock;
  getSuggestions: jest.Mock;
  setSale: jest.Mock;
}

describe('ProductController (integration, mocked Prisma)', () => {
  let app: INestApplication;
  let svc: ServiceMock;
  const http = (): Server => app.getHttpServer() as Server;

  beforeAll(async () => {
    svc = {
      create: jest.fn(),
      findAllPaginated: jest.fn(),
      findOne: jest.fn(),
      search: jest.fn(),
      verify: jest.fn(),
      setBanned: jest.fn(),
      aiReview: jest.fn(),
      getSuggestions: jest.fn(),
      setSale: jest.fn(),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        { provide: ProductService, useValue: svc },
        { provide: APP_GUARD, useClass: TestAuthGuard },
      ],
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

  describe('GET /product', () => {
    it('returns the paginated payload from the service', async () => {
      svc.findAllPaginated.mockResolvedValueOnce({
        data: [{ id: 1, name: 'Mug' }],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      });

      const res = await request(http())
        .get('/product?page=1&limit=10')
        .expect(200);

      const body = res.body as {
        data: unknown[];
        meta: { total: number };
      };
      expect(body.data).toEqual([{ id: 1, name: 'Mug' }]);
      expect(body.meta.total).toBe(1);
    });
  });

  describe('GET /product/:id', () => {
    it('returns 200 with the found product', async () => {
      svc.findOne.mockResolvedValueOnce({ id: 7, name: 'Hat' });
      const res = await request(http()).get('/product/7').expect(200);
      expect(res.body).toEqual({ id: 7, name: 'Hat' });
      expect(svc.findOne).toHaveBeenCalledWith(7);
    });

    it('propagates a NotFoundException from the service as 404', async () => {
      svc.findOne.mockRejectedValueOnce(new NotFoundException('not found'));

      await request(http()).get('/product/999').expect(404);
    });
  });

  describe('POST /product', () => {
    const validBody = {
      name: 'Pencil',
      description: 'HB graphite',
      stock: 100,
      price: 1.5,
      displayPrice: 1.99,
      subcategoryId: 1,
      storeId: 2,
    };

    it('rejects unauthenticated requests with 403', async () => {
      await request(http()).post('/product').send(validBody).expect(403);
      expect(svc.create).not.toHaveBeenCalled();
    });

    it('rejects an empty body with 400 via the global ValidationPipe', async () => {
      await request(http())
        .post('/product')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({})
        .expect(400);
    });

    it('rejects extra fields when forbidNonWhitelisted is on', async () => {
      await request(http())
        .post('/product')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({ ...validBody, hackerField: 'pwned' })
        .expect(400);
    });

    it('rejects a non-integer storeId with 400', async () => {
      await request(http())
        .post('/product')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({ ...validBody, storeId: 'not-a-number' })
        .expect(400);
    });

    it('creates the product when authenticated and body is valid', async () => {
      svc.create.mockResolvedValueOnce({ id: 42, ...validBody });

      const res = await request(http())
        .post('/product')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send(validBody)
        .expect(201);

      const body = res.body as { id: number };
      expect(body.id).toBe(42);
      expect(svc.create).toHaveBeenCalledTimes(1);
      const callArgs = svc.create.mock.calls[0] as [
        typeof validBody,
        { id: string; role: string },
      ];
      expect(callArgs[0]).toMatchObject(validBody);
      expect(callArgs[1]).toEqual({ id: 'u1', role: 'SELLER' });
    });
  });

  describe('PATCH /product/:id/sale', () => {
    const saleBody = {
      saleEnabled: true,
      saleDiscountPercent: 20,
      saleEndsAt: null,
    };

    it('forwards to the service when authenticated and body is valid', async () => {
      svc.setSale.mockResolvedValueOnce({ ok: true });

      const res = await request(http())
        .patch('/product/7/sale')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send(saleBody)
        .expect(200);

      expect(res.body).toEqual({ ok: true });
      expect(svc.setSale).toHaveBeenCalledTimes(1);
      const args = svc.setSale.mock.calls[0] as [
        number,
        typeof saleBody,
        { id: string; role: string },
      ];
      expect(args[0]).toBe(7);
      expect(args[1]).toMatchObject(saleBody);
      expect(args[2]).toEqual({ id: 'u1', role: 'SELLER' });
    });

    it('rejects a discount over 90 with 400 via the ValidationPipe', async () => {
      await request(http())
        .patch('/product/7/sale')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({ saleEnabled: true, saleDiscountPercent: 99, saleEndsAt: null })
        .expect(400);

      expect(svc.setSale).not.toHaveBeenCalled();
    });
  });

  describe('PATCH /product/:id/ai-review (ApiKeyGuard)', () => {
    it('rejects without the api key header with 403', async () => {
      await request(http())
        .patch('/product/5/ai-review')
        .send({ decision: 'approved' })
        .expect(403);
    });

    it('forwards to the service when the api key matches', async () => {
      svc.aiReview.mockResolvedValueOnce({ ok: true });

      await request(http())
        .patch('/product/5/ai-review')
        .set('x-api-key', 'test-secret')
        .send({ decision: 'approved', reason: 'Auto-approved' })
        .expect(200);

      expect(svc.aiReview).toHaveBeenCalledTimes(1);
      const callArgs = svc.aiReview.mock.calls[0] as [
        number,
        { decision: string; reason: string },
      ];
      expect(callArgs[0]).toBe(5);
      expect(callArgs[1].decision).toBe('approved');
    });
  });

  describe('GET /product/:id/suggestions', () => {
    it('returns the betterDeal + alternatives payload from the service', async () => {
      const payload = {
        betterDeal: {
          id: 2,
          name: 'Xbox Controller',
          displayPrice: 52,
          stock: 5,
          store: { id: 3, slug: 'store-c', name: 'Store C' },
          thumbnail: null,
        },
        alternatives: [],
      };
      svc.getSuggestions.mockResolvedValueOnce(payload);

      const res = await request(http())
        .get('/product/9/suggestions')
        .expect(200);

      expect(res.body).toEqual(payload);
      expect(svc.getSuggestions).toHaveBeenCalledWith(9);
    });

    it('propagates a NotFoundException from the service as 404', async () => {
      svc.getSuggestions.mockRejectedValueOnce(new NotFoundException('nope'));
      await request(http()).get('/product/999/suggestions').expect(404);
    });
  });

  describe('GET /product/search', () => {
    it('passes empty string when q is missing', async () => {
      svc.search.mockResolvedValueOnce([]);
      await request(http()).get('/product/search').expect(200);
      expect(svc.search).toHaveBeenCalledWith('', 5);
    });

    it('parses the limit query as a number', async () => {
      svc.search.mockResolvedValueOnce([]);
      await request(http()).get('/product/search?q=lamp&limit=12').expect(200);
      expect(svc.search).toHaveBeenCalledWith('lamp', 12);
    });
  });
});
