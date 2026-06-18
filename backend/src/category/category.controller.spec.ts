/**
 * Authorization tests for the Categories HTTP layer: mutations are admin-only,
 * reads are public. Boots a real Nest app with a Reflector-aware global guard
 * (the same deny-by-default wiring the app uses) and a mocked service.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';

describe('CategoryController (authorization)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const svc = {
    create: jest.fn(),
    findAllPaginated: jest.fn(),
    findAllNames: jest.fn(),
    findAllNamesAndSubcategoriesNames: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [
        { provide: CategoryService, useValue: svc },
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

  const asRole = (role: string) =>
    request(http())
      .post('/category')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', role);

  it('rejects category creation for a non-admin and never calls the service', async () => {
    await asRole('SELLER').send({ name: 'Pets' }).expect(403);
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('rejects category creation for an unauthenticated caller', async () => {
    await request(http()).post('/category').send({ name: 'Pets' }).expect(403);
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('allows category creation for an admin', async () => {
    svc.create.mockResolvedValueOnce({ id: 1, name: 'Pets' });
    await asRole('ADMIN').send({ name: 'Pets' }).expect(201);
    expect(svc.create).toHaveBeenCalledTimes(1);
  });

  it('rejects update and delete for a non-admin', async () => {
    await request(http())
      .patch('/category/1')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .send({ name: 'X' })
      .expect(403);
    await request(http())
      .delete('/category/1')
      .set('x-test-user-id', 'u1')
      .set('x-test-role', 'SELLER')
      .expect(403);
    expect(svc.update).not.toHaveBeenCalled();
    expect(svc.remove).not.toHaveBeenCalled();
  });

  it('allows public reads without authentication', async () => {
    svc.findAllPaginated.mockResolvedValueOnce({ data: [], meta: {} });
    await request(http()).get('/category').expect(200);
  });

  it('serves names-and-subcategories on the correctly-spelled path', async () => {
    svc.findAllNamesAndSubcategoriesNames.mockResolvedValueOnce([]);
    await request(http())
      .get('/category/category-names-and-subcategories-names')
      .expect(200);
    expect(svc.findAllNamesAndSubcategoriesNames).toHaveBeenCalledTimes(1);
  });

  it('keeps the misspelled path working as a deprecated alias', async () => {
    svc.findAllNamesAndSubcategoriesNames.mockResolvedValueOnce([]);
    await request(http())
      .get('/category/categoy-names-and-subcategories-names')
      .expect(200);
    expect(svc.findAllNamesAndSubcategoriesNames).toHaveBeenCalledTimes(1);
  });
});
