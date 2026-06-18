/**
 * Authorization tests for the Store Status Logs HTTP layer: create/update/
 * delete and the non-scoped reads are admin-only; the seller-scoped dashboard
 * read stays available to any authenticated user (scoped in the handler).
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';
import { StoreStatusLogController } from './store-status-log.controller';
import { StoreStatusLogService } from './store-status-log.service';

describe('StoreStatusLogController (authorization)', () => {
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
      controllers: [StoreStatusLogController],
      providers: [
        { provide: StoreStatusLogService, useValue: svc },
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

  const body = { storeId: 1, status: 'PENDING', title: 'Pending review' };

  it('rejects creating a status log for a non-admin', async () => {
    await request(http())
      .post('/store-status-log')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .send(body)
      .expect(403);
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('allows creating a status log for an admin', async () => {
    svc.create.mockResolvedValueOnce({ id: 1 });
    await request(http())
      .post('/store-status-log')
      .set('x-test-user-id', 'a1')
      .set('x-test-role', 'ADMIN')
      .send(body)
      .expect(201);
    expect(svc.create).toHaveBeenCalledTimes(1);
  });

  it('rejects the non-scoped list for a non-admin', async () => {
    await request(http())
      .get('/store-status-log')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .expect(403);
    expect(svc.findAllPaginated).not.toHaveBeenCalled();
  });

  it('serves the seller-scoped dashboard to an authenticated seller', async () => {
    svc.findAllPaginated.mockResolvedValueOnce({ data: [], meta: {} });
    await request(http())
      .get('/store-status-log/dashboard')
      .set('x-test-user-id', 'u-seller')
      .set('x-test-role', 'SELLER')
      .expect(200);
    const calls = svc.findAllPaginated.mock.calls as Array<[unknown, string]>;
    expect(calls[0][1]).toBe('u-seller');
  });
});
