/**
 * Authorization tests for the Home HTTP layer: featured-list mutations are
 * admin-only, while the featured reads are public.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

describe('HomeController (authorization)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const svc = {
    getFeatured: jest.fn(),
    getFeaturedProductIds: jest.fn(),
    getFeaturedStoreIds: jest.fn(),
    setFeaturedProducts: jest.fn(),
    setFeaturedStores: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [HomeController],
      providers: [
        { provide: HomeService, useValue: svc },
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
    Object.values(svc).forEach((fn) => fn.mockReset());
  });

  const body = { items: [{ productId: 1, position: 0 }] };

  it('rejects replacing featured products for a non-admin', async () => {
    await request(http())
      .put('/home/featured/products')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .send(body)
      .expect(403);
    expect(svc.setFeaturedProducts).not.toHaveBeenCalled();
  });

  it('allows replacing featured products for an admin', async () => {
    svc.setFeaturedProducts.mockResolvedValueOnce({ ok: true });
    await request(http())
      .put('/home/featured/products')
      .set('x-test-user-id', 'a1')
      .set('x-test-role', 'ADMIN')
      .send(body)
      .expect(200);
    expect(svc.setFeaturedProducts).toHaveBeenCalledTimes(1);
  });

  it('serves the featured home data publicly', async () => {
    svc.getFeatured.mockResolvedValueOnce({ products: [], stores: [] });
    await request(http()).get('/home/featured').expect(200);
  });
});
