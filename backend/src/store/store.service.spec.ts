import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { StoreService } from './store.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';

interface PrismaMock {
  store: {
    findFirst: jest.Mock;
    findUnique: jest.Mock;
    count: jest.Mock;
    update: jest.Mock;
  };
  user: { findUnique: jest.Mock };
  storeStatusLog: { create: jest.Mock };
  $transaction: jest.Mock;
}

interface ServiceWithPrivate {
  generateUniqueSlug(name: string, excludeId?: number): Promise<string>;
}

describe('StoreService', () => {
  let service: StoreService;
  let prismaMock: PrismaMock;

  beforeEach(async () => {
    prismaMock = {
      store: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      user: { findUnique: jest.fn() },
      storeStatusLog: { create: jest.fn() },
      $transaction: jest.fn(),
    };
    prismaMock.$transaction.mockImplementation(
      (cb: (tx: PrismaMock) => unknown) => cb(prismaMock),
    );

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        StoreService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: NotificationService,
          useValue: {
            notifyAdmins: jest.fn().mockResolvedValue(undefined),
            notifyUser: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = moduleRef.get<StoreService>(StoreService);
  });

  describe('generateUniqueSlug', () => {
    const callPrivate = (name: string, excludeId?: number): Promise<string> =>
      (service as unknown as ServiceWithPrivate).generateUniqueSlug(
        name,
        excludeId,
      );

    it('returns the base slug when no collision exists', async () => {
      prismaMock.store.findFirst.mockResolvedValueOnce(null);
      const slug = await callPrivate('My Cool Shop');
      expect(slug).toBe('my-cool-shop');
      expect(prismaMock.store.findFirst).toHaveBeenCalledTimes(1);
    });

    it('appends -2 on the first collision', async () => {
      prismaMock.store.findFirst
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce(null);
      const slug = await callPrivate('My Shop');
      expect(slug).toBe('my-shop-2');
    });

    it('keeps probing until a free slot is found', async () => {
      prismaMock.store.findFirst
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 })
        .mockResolvedValueOnce({ id: 3 })
        .mockResolvedValueOnce(null);
      const slug = await callPrivate('Shop');
      expect(slug).toBe('shop-4');
      expect(prismaMock.store.findFirst).toHaveBeenCalledTimes(4);
    });

    it('falls back to "store" when slugify yields an empty string', async () => {
      prismaMock.store.findFirst.mockResolvedValueOnce(null);
      const slug = await callPrivate('!!!');
      expect(slug).toBe('store');
    });

    it('excludes the given id from the collision lookup when updating', async () => {
      prismaMock.store.findFirst.mockResolvedValueOnce(null);
      await callPrivate('Renamed Shop', 42);
      const calls = prismaMock.store.findFirst.mock.calls as Array<
        [{ where: { NOT?: { id: number } } }]
      >;
      expect(calls[0][0].where.NOT).toEqual({ id: 42 });
    });
  });

  describe('create', () => {
    it('rejects when the same user already owns a store with the same name', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        isPremium: true,
        premiumExpiresAt: null,
      });
      prismaMock.store.findFirst.mockResolvedValueOnce({
        id: 99,
        name: 'Shop',
      });

      const dto: CreateStoreDto = {
        name: 'Shop',
        description: 'd',
        userId: 'u1',
      } as CreateStoreDto;

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('updateSale', () => {
    const baseDto = (overrides: Partial<UpdateSaleDto> = {}): UpdateSaleDto =>
      ({
        saleEnabled: true,
        saleDiscountPercent: 20,
        saleLabel: 'Spring',
        saleEndsAt: null,
        ...overrides,
      }) as UpdateSaleDto;

    it('rejects when a seller tries to update a sale on a store they do not own', async () => {
      prismaMock.store.findUnique.mockResolvedValueOnce({
        id: 1,
        userId: 'owner-id',
        name: 'Shop',
      });

      await expect(
        service.updateSale(1, baseDto(), {
          id: 'other-user',
          role: 'SELLER',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prismaMock.store.update).not.toHaveBeenCalled();
    });

    it('allows admins to update the sale on any store', async () => {
      prismaMock.store.findUnique.mockResolvedValueOnce({
        id: 1,
        userId: 'owner-id',
        name: 'Shop',
      });
      prismaMock.store.update.mockResolvedValueOnce({});

      const result = await service.updateSale(
        1,
        baseDto({
          saleDiscountPercent: 15,
          saleLabel: 'Flash',
          saleEndsAt: '2026-06-01T00:00:00.000Z',
        }),
        { id: 'admin-id', role: 'ADMIN' },
      );

      expect(result).toEqual({ ok: true });
      const dataMatcher = expect.objectContaining({
        saleEnabled: true,
        saleDiscountPercent: 15,
        saleLabel: 'Flash',
        saleEndsAt: expect.any(Date) as Date,
      }) as object;
      expect(prismaMock.store.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: dataMatcher,
        }),
      );
    });

    it('clears saleEndsAt when the DTO passes null', async () => {
      prismaMock.store.findUnique.mockResolvedValueOnce({
        id: 1,
        userId: 'owner-id',
        name: 'Shop',
      });
      prismaMock.store.update.mockResolvedValueOnce({});

      await service.updateSale(
        1,
        baseDto({
          saleEnabled: false,
          saleDiscountPercent: 1,
          saleLabel: '',
          saleEndsAt: null,
        }),
        { id: 'owner-id', role: 'SELLER' },
      );

      const calls = prismaMock.store.update.mock.calls as Array<
        [{ data: { saleEndsAt: Date | null } }]
      >;
      expect(calls[0][0].data.saleEndsAt).toBeNull();
    });
  });
});
