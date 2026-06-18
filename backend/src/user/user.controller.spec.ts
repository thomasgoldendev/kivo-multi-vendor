/**
 * Authorization tests for the Users HTTP layer.
 *
 * User administration (listing, emails, get/update/delete, create, avatar,
 * ban/unban) is admin-only. The self-service premium endpoints stay available
 * to any authenticated user.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { TestAuthGuard } from '../../test/test-auth.guard';

// UserService imports the ESM-only better-auth via src/auth/auth; mock it so
// the controller can be loaded under Jest. The service itself is replaced with
// a mock below, so the auth shape only needs to exist.
jest.mock('../auth/auth', () => ({
  auth: { api: { signUpEmail: jest.fn() } },
}));

import { UserController } from './user.controller';
import { UserService } from './user.service';

describe('UserController (authorization)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const svc = {
    create: jest.fn(),
    findAll: jest.fn(),
    findAllWithEmails: jest.fn(),
    findAllDisplayPaginated: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    setBanned: jest.fn(),
    getPremiumStatus: jest.fn(),
    uploadAvatar: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        { provide: UserService, useValue: svc },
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

  const seller = (req: request.Test) =>
    req.set('x-test-user-id', 'u1').set('x-test-role', 'SELLER');
  const admin = (req: request.Test) =>
    req.set('x-test-user-id', 'a1').set('x-test-role', 'ADMIN');

  it('rejects listing users for a non-admin', async () => {
    await seller(request(http()).get('/user')).expect(403);
    expect(svc.findAll).not.toHaveBeenCalled();
  });

  it('rejects reading users-with-emails for a non-admin', async () => {
    await seller(request(http()).get('/user/users-with-emails')).expect(403);
    expect(svc.findAllWithEmails).not.toHaveBeenCalled();
  });

  it('allows listing users for an admin', async () => {
    svc.findAll.mockResolvedValueOnce([]);
    await admin(request(http()).get('/user')).expect(200);
    expect(svc.findAll).toHaveBeenCalledTimes(1);
  });

  it('rejects banning a user for a non-admin (the ban/unban authority gap)', async () => {
    await seller(request(http()).patch('/user/victim/ban')).expect(403);
    await seller(request(http()).patch('/user/victim/unban')).expect(403);
    expect(svc.setBanned).not.toHaveBeenCalled();
  });

  it('allows banning a user for an admin', async () => {
    svc.setBanned.mockResolvedValueOnce({ id: 'victim', isBanned: true });
    await admin(request(http()).patch('/user/victim/ban')).expect(200);
    expect(svc.setBanned).toHaveBeenCalledWith('victim', true);
  });

  it('rejects updating and deleting a user for a non-admin', async () => {
    await seller(request(http()).patch('/user/other').send({})).expect(403);
    await seller(request(http()).delete('/user/other')).expect(403);
    expect(svc.update).not.toHaveBeenCalled();
    expect(svc.remove).not.toHaveBeenCalled();
  });

  it('lets any authenticated user upgrade their own premium', async () => {
    svc.update.mockResolvedValueOnce({ id: 'u1', isPremium: true });
    await seller(request(http()).post('/user/upgrade-premium')).expect(201);
    expect(svc.update).toHaveBeenCalledTimes(1);
  });

  it('lets any authenticated user read their own premium status', async () => {
    svc.getPremiumStatus.mockResolvedValueOnce({ isPremium: false });
    await seller(request(http()).get('/user/premium-status')).expect(200);
    expect(svc.getPremiumStatus).toHaveBeenCalledWith('u1');
  });
});
