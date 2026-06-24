/**
 * Controller-level integration tests for the Stores HTTP layer.
 *
 * Same approach as ProductController.spec — boots a real Nest app,
 * mocks `StoreService` and the AuthGuard. Focuses on:
 *   – the @Post() create flow + DTO validation
 *   – the seller-vs-admin branching baked into the controller for
 *     /dashboard and /store-names
 *   – the @Patch(':id/sale') guard wiring + 400s from UpdateSaleDto
 */
import {
  ForbiddenException,
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';

import { StoreController } from './store.controller';
import { StoreService } from './store.service';
import { PRESETS } from '../common/customization/presets';

interface ServiceMock {
  create: jest.Mock;
  findAllPaginated: jest.Mock;
  findAllNames: jest.Mock;
  findOne: jest.Mock;
  findBySlug: jest.Mock;
  updateSale: jest.Mock;
  updateCustomization: jest.Mock;
}

describe('StoreController (integration, mocked Prisma)', () => {
  let app: INestApplication;
  let svc: ServiceMock;
  const http = (): Server => app.getHttpServer() as Server;

  beforeAll(async () => {
    svc = {
      create: jest.fn(),
      findAllPaginated: jest.fn(),
      findAllNames: jest.fn(),
      findOne: jest.fn(),
      findBySlug: jest.fn(),
      updateSale: jest.fn(),
      updateCustomization: jest.fn(),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [StoreController],
      providers: [
        { provide: StoreService, useValue: svc },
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

  describe('PATCH /store/:id/customization', () => {
    const validV2 = () =>
      JSON.parse(JSON.stringify(PRESETS.DEFAULT)) as Record<string, unknown>;
    const auth = (req: request.Test): request.Test =>
      req.set('x-test-user-id', 'u1').set('x-test-role', 'SELLER');

    it('rejects unauthenticated requests with 403', async () => {
      await request(http())
        .patch('/store/1/customization')
        .send(validV2())
        .expect(403);
    });

    it('accepts a valid v2 customization and calls the service', async () => {
      svc.updateCustomization.mockResolvedValue({ ok: true });
      await auth(request(http()).patch('/store/1/customization'))
        .send(validV2())
        .expect(200);
      expect(svc.updateCustomization).toHaveBeenCalledTimes(1);
    });

    it('rejects an unknown section type with 400', async () => {
      const body = validV2();
      (body.sections as Array<{ type: string }>)[0].type = 'mystery';
      await auth(request(http()).patch('/store/1/customization'))
        .send(body)
        .expect(400);
      expect(svc.updateCustomization).not.toHaveBeenCalled();
    });

    it('rejects a non-v2 version with 400', async () => {
      const body = validV2();
      body.version = 1;
      await auth(request(http()).patch('/store/1/customization'))
        .send(body)
        .expect(400);
    });

    it('accepts a v2 customization that includes a hero section', async () => {
      svc.updateCustomization.mockResolvedValue({ ok: true });
      const body = validV2();
      (body.sections as Array<Record<string, unknown>>).push({
        id: 'hero-1',
        type: 'hero',
        enabled: true,
        config: {
          heading: 'Hello',
          subheading: '',
          imageUrl: null,
          ctaLabel: 'Shop',
          ctaHref: '#products',
          layout: 'centered',
          overlay: 'none',
          headingFont: 'inter',
          headingColor: '#111111',
          animation: 'none',
        },
      });
      await auth(request(http()).patch('/store/1/customization'))
        .send(body)
        .expect(200);
      expect(svc.updateCustomization).toHaveBeenCalledTimes(1);
    });

    it('accepts a v2 customization that includes a featuredProducts section', async () => {
      svc.updateCustomization.mockResolvedValue({ ok: true });
      const body = validV2();
      (body.sections as Array<Record<string, unknown>>).push({
        id: 'featured-1',
        type: 'featuredProducts',
        enabled: true,
        config: {
          heading: 'Featured products',
          productIds: [1, 2, 3],
          layout: 'grid',
          cardStyle: 'basic',
          accentBadge: false,
          badgeLabel: 'Featured',
        },
      });
      await auth(request(http()).patch('/store/1/customization'))
        .send(body)
        .expect(200);
      expect(svc.updateCustomization).toHaveBeenCalledTimes(1);
    });

    it('rejects a featuredProducts section with non-numeric productIds', async () => {
      const body = validV2();
      (body.sections as Array<Record<string, unknown>>).push({
        id: 'featured-1',
        type: 'featuredProducts',
        enabled: true,
        config: {
          heading: 'Featured products',
          productIds: ['not-a-number'],
          layout: 'grid',
          cardStyle: 'basic',
          accentBadge: false,
          badgeLabel: 'Featured',
        },
      });
      await auth(request(http()).patch('/store/1/customization'))
        .send(body)
        .expect(400);
      expect(svc.updateCustomization).not.toHaveBeenCalled();
    });

    const richText = (id: string) => ({
      id,
      type: 'richText',
      enabled: true,
      config: {
        contentMd: '## About\n\nText',
        font: 'inter',
        textColor: '#111111',
        align: 'left',
        dropCap: false,
        columns: 1,
      },
    });

    it('accepts a v2 customization with multiple richText sections', async () => {
      svc.updateCustomization.mockResolvedValue({ ok: true });
      const body = validV2();
      (body.sections as Array<Record<string, unknown>>).push(
        richText('rt-1'),
        richText('rt-2'),
      );
      await auth(request(http()).patch('/store/1/customization'))
        .send(body)
        .expect(200);
      expect(svc.updateCustomization).toHaveBeenCalledTimes(1);
    });

    it('rejects a richText section with an invalid columns value', async () => {
      const body = validV2();
      const bad = richText('rt-1');
      (bad.config as Record<string, unknown>).columns = 3;
      (body.sections as Array<Record<string, unknown>>).push(bad);
      await auth(request(http()).patch('/store/1/customization'))
        .send(body)
        .expect(400);
      expect(svc.updateCustomization).not.toHaveBeenCalled();
    });
  });

  describe('POST /store', () => {
    const validBody = {
      name: 'Paws & Claws',
      description: 'Pet supplies',
      userId: 'u1',
    };

    it('rejects unauthenticated requests with 403', async () => {
      await request(http()).post('/store').send(validBody).expect(403);
    });

    it('rejects an empty body with 400', async () => {
      await request(http())
        .post('/store')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({})
        .expect(400);
    });

    it('rejects a malformed logoUrl with 400', async () => {
      await request(http())
        .post('/store')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({ ...validBody, logoUrl: 'not-a-url' })
        .expect(400);
    });

    it('passes isAdmin=false for SELLER role', async () => {
      svc.create.mockResolvedValueOnce({ id: 1 });

      await request(http())
        .post('/store')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send(validBody)
        .expect(201);

      const calls = svc.create.mock.calls as Array<[typeof validBody, boolean]>;
      expect(calls[0][1]).toBe(false);
    });

    it('passes isAdmin=true for ADMIN role', async () => {
      svc.create.mockResolvedValueOnce({ id: 1 });

      await request(http())
        .post('/store')
        .set('x-test-user-id', 'admin-1')
        .set('x-test-role', 'ADMIN')
        .send(validBody)
        .expect(201);

      const calls = svc.create.mock.calls as Array<[typeof validBody, boolean]>;
      expect(calls[0][1]).toBe(true);
    });
  });

  describe('GET /store/dashboard', () => {
    it('scopes SELLER queries to userId, drops scope for ADMIN', async () => {
      svc.findAllPaginated.mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
      });

      await request(http())
        .get('/store/dashboard?page=1&limit=10')
        .set('x-test-user-id', 'u-seller')
        .set('x-test-role', 'SELLER')
        .expect(200);

      await request(http())
        .get('/store/dashboard?page=1&limit=10')
        .set('x-test-user-id', 'u-admin')
        .set('x-test-role', 'ADMIN')
        .expect(200);

      const calls = svc.findAllPaginated.mock.calls as Array<
        [unknown, string | undefined, boolean]
      >;
      expect(calls[0][1]).toBe('u-seller');
      expect(calls[1][1]).toBeUndefined();
    });
  });

  describe('GET /store/store-names', () => {
    it('passes the seller userId; passes undefined for ADMIN', async () => {
      svc.findAllNames.mockResolvedValue([]);

      await request(http())
        .get('/store/store-names')
        .set('x-test-user-id', 'u-seller')
        .set('x-test-role', 'SELLER')
        .expect(200);
      await request(http())
        .get('/store/store-names')
        .set('x-test-user-id', 'u-admin')
        .set('x-test-role', 'ADMIN')
        .expect(200);

      const calls = svc.findAllNames.mock.calls as Array<[string | undefined]>;
      expect(calls[0][0]).toBe('u-seller');
      expect(calls[1][0]).toBeUndefined();
    });
  });

  describe('GET /store/:id', () => {
    it('propagates a NotFoundException as 404', async () => {
      svc.findOne.mockRejectedValueOnce(new NotFoundException('nope'));
      await request(http()).get('/store/999').expect(404);
    });
  });

  describe('PATCH /store/:id/sale', () => {
    const validSale = {
      saleEnabled: true,
      saleDiscountPercent: 20,
      saleLabel: 'Spring',
      saleEndsAt: null,
    };

    it('rejects unauthenticated callers with 403', async () => {
      await request(http()).patch('/store/1/sale').send(validSale).expect(403);
    });

    it('rejects saleDiscountPercent > 90 with 400', async () => {
      await request(http())
        .patch('/store/1/sale')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({ ...validSale, saleDiscountPercent: 95 })
        .expect(400);
    });

    it('rejects saleDiscountPercent < 1 with 400', async () => {
      await request(http())
        .patch('/store/1/sale')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({ ...validSale, saleDiscountPercent: 0 })
        .expect(400);
    });

    it('rejects saleLabel longer than 60 chars with 400', async () => {
      await request(http())
        .patch('/store/1/sale')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send({ ...validSale, saleLabel: 'x'.repeat(61) })
        .expect(400);
    });

    it('propagates a ForbiddenException from the service as 403', async () => {
      svc.updateSale.mockRejectedValueOnce(
        new ForbiddenException('not your store'),
      );

      await request(http())
        .patch('/store/1/sale')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send(validSale)
        .expect(403);
    });

    it('forwards the dto + user to the service on the happy path', async () => {
      svc.updateSale.mockResolvedValueOnce({ ok: true });

      await request(http())
        .patch('/store/1/sale')
        .set('x-test-user-id', 'u1')
        .set('x-test-role', 'SELLER')
        .send(validSale)
        .expect(200);

      const calls = svc.updateSale.mock.calls as Array<
        [number, typeof validSale, { id: string; role: string }]
      >;
      expect(calls[0][0]).toBe(1);
      expect(calls[0][1]).toMatchObject(validSale);
      expect(calls[0][2]).toEqual({ id: 'u1', role: 'SELLER' });
    });
  });
});
