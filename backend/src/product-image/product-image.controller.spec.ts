/**
 * Authorization tests for the Product Images HTTP layer: mutations are
 * admin-only, reads are public.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';
import { ProductImageController } from './product-image.controller';
import { ProductImageService } from './product-image.service';

describe('ProductImageController (authorization)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const svc = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [ProductImageController],
      providers: [
        { provide: ProductImageService, useValue: svc },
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

  const body = { url: 'https://cdn.example.com/x.jpg', productId: 1 };

  it('rejects creation for a non-admin and never calls the service', async () => {
    await request(http())
      .post('/product-image')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .send(body)
      .expect(403);
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('allows creation for an admin', async () => {
    svc.create.mockResolvedValueOnce({ id: 1 });
    await request(http())
      .post('/product-image')
      .set('x-test-user-id', 'a1')
      .set('x-test-role', 'ADMIN')
      .send(body)
      .expect(201);
    expect(svc.create).toHaveBeenCalledTimes(1);
  });

  it('allows public reads without authentication', async () => {
    svc.findAll.mockResolvedValueOnce([]);
    await request(http()).get('/product-image').expect(200);
  });
});
