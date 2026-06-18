/**
 * Authorization tests for the Subcategories HTTP layer: mutations are
 * admin-only, reads are public.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';
import { SubCategoryController } from './sub-category.controller';
import { SubCategoryService } from './sub-category.service';

describe('SubCategoryController (authorization)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const svc = {
    create: jest.fn(),
    findAllPaginated: jest.fn(),
    findAllNames: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [SubCategoryController],
      providers: [
        { provide: SubCategoryService, useValue: svc },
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

  const body = { name: 'Dog Food', categoryId: 1 };

  it('rejects creation for a non-admin and never calls the service', async () => {
    await request(http())
      .post('/sub-category')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .send(body)
      .expect(403);
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('allows creation for an admin', async () => {
    svc.create.mockResolvedValueOnce({ id: 1 });
    await request(http())
      .post('/sub-category')
      .set('x-test-user-id', 'a1')
      .set('x-test-role', 'ADMIN')
      .send(body)
      .expect(201);
    expect(svc.create).toHaveBeenCalledTimes(1);
  });

  it('allows public reads without authentication', async () => {
    svc.findAllPaginated.mockResolvedValueOnce({ data: [], meta: {} });
    await request(http()).get('/sub-category').expect(200);
  });
});
