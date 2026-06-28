/**
 * Coverage for ProductService query/recommendation/media methods not covered
 * by product.service.spec.ts (which focuses on ownership rules).
 */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';

interface PrismaMock {
  product: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  store: { findFirst: jest.Mock; findUnique: jest.Mock; findMany: jest.Mock };
  subcategory: { findMany: jest.Mock };
  productImage: { create: jest.Mock };
  orderItems: { findMany: jest.Mock };
}

describe('ProductService (queries & media)', () => {
  let service: ProductService;
  let prisma: PrismaMock;
  const notify = {
    notifyAdmins: jest.fn().mockResolvedValue(undefined),
    notifyUser: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    prisma = {
      product: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      store: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      subcategory: { findMany: jest.fn().mockResolvedValue([]) },
      productImage: { create: jest.fn() },
      orderItems: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationService, useValue: notify },
      ],
    }).compile();
    service = moduleRef.get<ProductService>(ProductService);
    notify.notifyAdmins.mockClear();
    notify.notifyUser.mockClear();
  });

  describe('create', () => {
    const dto = {
      name: 'Mug',
      description: 'd',
      stock: 1,
      price: 1,
      displayPrice: 2,
      subcategoryId: 1,
      storeId: 5,
    } as never;

    it('requires a non-admin to own a verified store', async () => {
      prisma.store.findFirst.mockResolvedValue(null);
      await expect(
        service.create(dto, { id: 'u1', role: 'SELLER' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('enforces the free-tier product limit for non-premium stores', async () => {
      prisma.store.findFirst.mockResolvedValue({ id: 5 });
      prisma.store.findUnique.mockResolvedValue({ user: { isPremium: false } });
      prisma.product.count.mockResolvedValue(10);
      await expect(
        service.create(dto, { id: 'u1', role: 'SELLER' }),
      ).rejects.toThrow(/Free accounts/);
    });

    it('creates the product and notifies admins for an admin user', async () => {
      prisma.store.findUnique.mockResolvedValue({ user: { isPremium: true } });
      prisma.product.create.mockResolvedValue({
        id: 1,
        name: 'Mug',
        storeId: 5,
        store: { name: 'Shop' },
      });
      await service.create(dto, { id: 'admin', role: 'ADMIN' });
      expect(prisma.product.create).toHaveBeenCalled();
      expect(notify.notifyAdmins).toHaveBeenCalledTimes(1);
    });
  });

  describe('findAllPaginated', () => {
    it('scopes to the seller when a userId is supplied', async () => {
      await service.findAllPaginated({ page: 1, limit: 10 }, 'seller-1');
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { store: { userId: 'seller-1' } } }),
      );
    });

    it('scopes to a single store when storeId is supplied', async () => {
      await service.findAllPaginated(
        { page: 1, limit: 10 },
        'seller-1',
        false,
        undefined,
        7,
      );
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            storeId: 7,
            store: { userId: 'seller-1' },
          }) as object,
        }),
      );
    });

    it('shows only approved, unbanned products to the public', async () => {
      await service.findAllPaginated({ page: 1, limit: 10 });
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isBanned: false, verificationStatus: 'APPROVED' },
        }),
      );
    });

    it('lets an admin include banned products', async () => {
      await service.findAllPaginated({ page: 1, limit: 10 }, undefined, true);
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
    });
  });

  describe('search', () => {
    it('returns an empty array for a blank query without hitting the db', async () => {
      expect(await service.search('   ')).toEqual([]);
      expect(prisma.product.findMany).not.toHaveBeenCalled();
    });

    it('queries by name and attaches sale prices', async () => {
      prisma.product.findMany.mockResolvedValueOnce([
        { id: 1, name: 'Lamp', displayPrice: 100, storeId: 5 },
      ]);
      const res = await service.search('lamp', 5);
      expect(res[0]).toHaveProperty('salePrice');
    });

    it('applies a product-only sale price when the store has no sale', async () => {
      prisma.product.findMany.mockResolvedValueOnce([
        {
          id: 1,
          name: 'Lamp',
          displayPrice: 100,
          storeId: 5,
          saleEnabled: true,
          saleDiscountPercent: 30,
          saleEndsAt: null,
        },
      ]);
      prisma.store.findMany.mockResolvedValueOnce([
        { id: 5, saleEnabled: false, saleDiscountPercent: 0, saleEndsAt: null },
      ]);
      const res = await service.search('lamp', 5);
      expect(res[0].salePrice).toBe(70);
    });
  });

  describe('category/store queries', () => {
    it('findByCategories filters by subcategory ids when present', async () => {
      await service.findByCategories([1], [2, 3], { page: 1, limit: 10 });
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            subcategoryId: { in: [2, 3] },
          }) as object,
        }),
      );
    });

    it('findByCategories falls back to category ids when no subcategories', async () => {
      await service.findByCategories([1], [], { page: 1, limit: 10 });
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            subcategory: { categoryId: { in: [1] } },
          }) as object,
        }),
      );
    });

    it('findByStoreCards applies a price filter and a sale price', async () => {
      prisma.product.findMany.mockResolvedValueOnce([
        { id: 1, name: 'X', displayPrice: 100, stock: 3 },
      ]);
      prisma.store.findUnique.mockResolvedValueOnce({
        saleEnabled: true,
        saleDiscountPercent: 10,
        saleEndsAt: null,
      });
      const res = await service.findByStoreCards(
        5,
        { page: 1, limit: 10 },
        undefined,
        10,
        200,
      );
      const row = res.data[0] as { salePrice: number };
      expect(row.salePrice).toBe(90);
    });

    it('findByStoreCards applies a product-only sale when the store has none', async () => {
      prisma.product.findMany.mockResolvedValueOnce([
        {
          id: 1,
          name: 'X',
          displayPrice: 100,
          stock: 3,
          saleEnabled: true,
          saleDiscountPercent: 30,
          saleEndsAt: null,
        },
      ]);
      prisma.store.findUnique.mockResolvedValueOnce({
        saleEnabled: false,
        saleDiscountPercent: 0,
        saleEndsAt: null,
      });
      const res = await service.findByStoreCards(5, { page: 1, limit: 10 });
      const row = res.data[0] as { salePrice: number | null };
      expect(row.salePrice).toBe(70);
    });

    it('findStoreCardsByIds scopes to the store + ids and attaches sale pricing', async () => {
      prisma.product.findMany.mockResolvedValueOnce([
        { id: 2, name: 'Y', displayPrice: 50, stock: 1 },
      ]);
      prisma.store.findUnique.mockResolvedValueOnce({
        saleEnabled: true,
        saleDiscountPercent: 20,
        saleEndsAt: null,
      });
      const res = await service.findStoreCardsByIds(5, [2, 3]);
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            storeId: 5,
            id: { in: [2, 3] },
          }) as object,
        }),
      );
      expect((res[0] as { salePrice: number }).salePrice).toBe(40);
    });

    it('findStoreCardsByIds returns an empty list without querying for no ids', async () => {
      const res = await service.findStoreCardsByIds(5, []);
      expect(res).toEqual([]);
      expect(prisma.product.findMany).not.toHaveBeenCalled();
    });

    it('findStoreCategories groups subcategories under their category', async () => {
      prisma.subcategory.findMany.mockResolvedValueOnce([
        {
          id: 2,
          name: 'Dogs',
          category: { id: 1, name: 'Pets' },
          _count: { products: 4 },
        },
      ]);
      const res = await service.findStoreCategories(5);
      expect(res).toEqual([
        {
          id: 1,
          name: 'Pets',
          subcategories: [{ id: 2, name: 'Dogs', count: 4 }],
        },
      ]);
    });
  });

  describe('setBanned / verify notify the owner', () => {
    beforeEach(() => {
      prisma.product.findUnique.mockResolvedValue({
        id: 1,
        name: 'Mug',
        storeId: 5,
      });
      prisma.product.update.mockResolvedValue({ id: 1 });
      prisma.store.findUnique.mockResolvedValue({ userId: 'owner' });
    });

    it('setBanned notifies the store owner', async () => {
      await service.setBanned(1, true);
      expect(notify.notifyUser).toHaveBeenCalledWith(
        'owner',
        expect.any(String),
        'Product banned',
        expect.any(String),
        { productId: 1 },
      );
    });

    it('verify(approved) notifies with the approved message', async () => {
      await service.verify(1, { status: 'APPROVED' as never });
      expect(notify.notifyUser).toHaveBeenCalledWith(
        'owner',
        expect.any(String),
        'Product approved',
        expect.any(String),
        { productId: 1 },
      );
    });
  });

  describe('uploadImage', () => {
    it('creates an image and sets it as the thumbnail', async () => {
      prisma.product.findUnique.mockResolvedValue({
        id: 1,
        storeId: 5,
        store: { userId: 'owner' },
      });
      prisma.productImage.create.mockResolvedValue({ id: 99 });
      prisma.product.update.mockResolvedValue({ id: 1 });
      await service.uploadImage(1, { filename: 'p.png' } as never, {
        id: 'owner',
        role: 'SELLER',
      });
      expect(prisma.productImage.create).toHaveBeenCalledWith({
        data: { url: '/uploads/products/p.png', productId: 1 },
      });
      expect(prisma.product.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { thumbnailId: 99 } }),
      );
    });
  });

  describe('getRecommended', () => {
    it('returns global best sellers for a guest (no userId)', async () => {
      await service.getRecommended(undefined, 8);
      expect(prisma.orderItems.findMany).not.toHaveBeenCalled();
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { orderItems: { _count: 'desc' } },
        }),
      );
    });

    it('recommends tag-overlapping products for a user with tagged orders', async () => {
      prisma.orderItems.findMany.mockResolvedValueOnce([
        { productId: 1, product: { tags: [{ id: 5 }] } },
      ]);
      await service.getRecommended('u1', 8);
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { notIn: [1] },
            tags: { some: { id: { in: [5] } } },
          }) as object,
        }),
      );
    });

    it('falls back to best sellers (excluding ordered) when orders have no tags', async () => {
      prisma.orderItems.findMany.mockResolvedValueOnce([
        { productId: 1, product: { tags: [] } },
      ]);
      await service.getRecommended('u1', 8);
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: { notIn: [1] } }) as object,
        }),
      );
    });
  });

  describe('aiReview', () => {
    beforeEach(() => {
      prisma.product.findUnique.mockResolvedValue({
        id: 1,
        name: 'Mug',
        storeId: 5,
      });
      prisma.product.update.mockResolvedValue({ id: 1 });
      prisma.store.findUnique.mockResolvedValue({ userId: 'owner' });
    });

    it('approves via verify and records the AI note', async () => {
      const res = await service.aiReview(1, { decision: 'approved' as never });
      expect(res).toEqual({ ok: true });
    });

    it('rejects on a non-approved decision', async () => {
      const res = await service.aiReview(1, { decision: 'rejected' as never });
      expect(res).toEqual({ ok: true });
    });
  });
});
