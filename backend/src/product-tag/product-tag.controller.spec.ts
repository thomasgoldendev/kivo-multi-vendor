/**
 * Authorization tests for the Product Tags HTTP layer: mutations are
 * admin-only, reads are public.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';
import { ProductTagController } from './product-tag.controller';
import { ProductTagService } from './product-tag.service';

describe('ProductTagController (authorization)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const svc = {
    create: jest.fn(),
    findAllPaginated: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [ProductTagController],
      providers: [
        { provide: ProductTagService, useValue: svc },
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

  it('rejects creation for a non-admin and never calls the service', async () => {
    await request(http())
      .post('/product-tag')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .send({ name: 'Grain-Free' })
      .expect(403);
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('allows creation for an admin', async () => {
    svc.create.mockResolvedValueOnce({ id: 1 });
    await request(http())
      .post('/product-tag')
      .set('x-test-user-id', 'a1')
      .set('x-test-role', 'ADMIN')
      .send({ name: 'Grain-Free' })
      .expect(201);
    expect(svc.create).toHaveBeenCalledTimes(1);
  });

  it('allows public reads without authentication', async () => {
    svc.findAllPaginated.mockResolvedValueOnce({ data: [], meta: {} });
    await request(http()).get('/product-tag').expect(200);
  });
});
