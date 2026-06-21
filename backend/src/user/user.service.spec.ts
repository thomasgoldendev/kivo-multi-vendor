import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';

const signUpEmail = jest.fn();
jest.mock('../auth/auth', () => ({
  auth: {
    api: { signUpEmail: (...args: unknown[]): unknown => signUpEmail(...args) },
  },
}));

import { UserService } from './user.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  user: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    findUniqueOrThrow: jest.Mock;
    count: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
}

describe('UserService', () => {
  let service: UserService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    signUpEmail.mockReset();
    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get<UserService>(UserService);
  });

  describe('create', () => {
    const dto = {
      name: 'Ann',
      email: 'ann@example.com',
      password: 'secret123',
    } as never;

    it('maps a 422 from Better Auth to a ConflictException', async () => {
      signUpEmail.mockRejectedValue({ status: 422 });
      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('maps an "already in use" message to a ConflictException', async () => {
      signUpEmail.mockRejectedValue({ message: 'Email already exists' });
      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('pre-verifies and defaults the role to CUSTOMER', async () => {
      signUpEmail.mockResolvedValue(undefined);
      prisma.user.findUniqueOrThrow.mockResolvedValue({ id: 'u1' });
      prisma.user.update.mockResolvedValue({ id: 'u1', role: 'CUSTOMER' });
      await service.create(dto);
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            emailVerified: true,
            role: 'CUSTOMER',
            phone: null,
          }) as object,
        }),
      );
    });

    it('sets a premium expiry when isPremium is requested', async () => {
      signUpEmail.mockResolvedValue(undefined);
      prisma.user.findUniqueOrThrow.mockResolvedValue({ id: 'u1' });
      prisma.user.update.mockResolvedValue({ id: 'u1' });
      await service.create({ ...dto, isPremium: true } as never);
      const calls = prisma.user.update.mock.calls as Array<
        [{ data: { isPremium?: boolean; premiumExpiresAt?: Date } }]
      >;
      expect(calls[0][0].data.isPremium).toBe(true);
      expect(calls[0][0].data.premiumExpiresAt).toBeInstanceOf(Date);
    });
  });

  describe('projections', () => {
    beforeEach(() => {
      prisma.user.findMany.mockResolvedValue([
        {
          id: 'u1',
          name: 'Ann',
          email: 'ann@example.com',
          role: 'CUSTOMER',
          createdAt: new Date('2026-01-01'),
          emailVerified: true,
        },
      ]);
    });

    it('findAllWithEmails returns id, name, email', async () => {
      expect(await service.findAllWithEmails()).toEqual([
        { id: 'u1', name: 'Ann', email: 'ann@example.com' },
      ]);
    });

    it('findAllDisplay returns the display projection', async () => {
      const res = await service.findAllDisplay();
      expect(res[0]).toMatchObject({ id: 'u1', role: 'CUSTOMER' });
    });

    it('findAll does not eagerly load stores or orders', async () => {
      await service.findAll();
      expect(prisma.user.findMany).toHaveBeenCalledWith();
    });
  });

  describe('findAllDisplayPaginated', () => {
    it('builds an OR search filter and pagination metadata', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      prisma.user.count.mockResolvedValue(0);
      await service.findAllDisplayPaginated({
        page: 1,
        limit: 10,
        search: 'a',
      });
      expect(prisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [{ name: { contains: 'a' } }, { email: { contains: 'a' } }],
          },
        }),
      );
    });
  });

  describe('findOne / update / remove', () => {
    it('findOne throws NotFoundException when missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.findOne('x')).rejects.toThrow(NotFoundException);
    });

    it('findOne fetches the user without eagerly loading stores or orders', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
      await service.findOne('u1');
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'u1' },
      });
    });

    it('update throws NotFoundException when missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.update('x', {})).rejects.toThrow(NotFoundException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('setBanned updates the flag for an existing user', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
      prisma.user.update.mockResolvedValue({ id: 'u1', isBanned: true });
      await service.setBanned('u1', true);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: { isBanned: true },
      });
    });

    it('remove deletes an existing user', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
      prisma.user.delete.mockResolvedValue({ id: 'u1' });
      await service.remove('u1');
      expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
    });
  });

  describe('updateProfile (self-service)', () => {
    it('persists only name and phone, ignoring smuggled privilege fields', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
      prisma.user.update.mockResolvedValue({ id: 'u1', name: 'New' });
      await service.updateProfile('u1', {
        name: 'New',
        phone: '+21622334455',
        // these must never reach Prisma even if smuggled into the payload
        role: 'ADMIN',
        isPremium: true,
        premiumExpiresAt: new Date(),
        email: 'attacker@evil.com',
      } as never);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: { name: 'New', phone: '+21622334455' },
      });
    });

    it('throws NotFoundException when the user is missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.updateProfile('x', { name: 'a' })).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
  });

  describe('getPremiumStatus', () => {
    it('is premium when the expiry is in the future', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        isPremium: true,
        premiumExpiresAt: new Date(Date.now() + 86_400_000),
      });
      const res = await service.getPremiumStatus('u1');
      expect(res.isPremium).toBe(true);
    });

    it('is not premium when the expiry has passed', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        isPremium: true,
        premiumExpiresAt: new Date(Date.now() - 1000),
      });
      const res = await service.getPremiumStatus('u1');
      expect(res.isPremium).toBe(false);
    });

    it('surfaces cancelAtPeriodEnd from the user record', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        isPremium: true,
        premiumExpiresAt: new Date(Date.now() + 86_400_000),
        cancelAtPeriodEnd: true,
      });
      const res = await service.getPremiumStatus('u1');
      expect(res.cancelAtPeriodEnd).toBe(true);
    });

    it('defaults cancelAtPeriodEnd to false when the user has no subscription', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        isPremium: false,
        premiumExpiresAt: null,
        cancelAtPeriodEnd: null,
      });
      const res = await service.getPremiumStatus('u1');
      expect(res.cancelAtPeriodEnd).toBe(false);
    });

    it('is manageable when a Stripe subscription exists', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        isPremium: true,
        premiumExpiresAt: new Date(Date.now() + 86_400_000),
        cancelAtPeriodEnd: false,
        stripeSubscriptionId: 'sub_1',
      });
      const res = await service.getPremiumStatus('u1');
      expect(res.manageable).toBe(true);
    });

    it('is not manageable for an admin-comped user with no subscription', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        isPremium: true,
        premiumExpiresAt: new Date(Date.now() + 86_400_000),
        cancelAtPeriodEnd: false,
        stripeSubscriptionId: null,
      });
      const res = await service.getPremiumStatus('u1');
      expect(res.manageable).toBe(false);
    });
  });
});
