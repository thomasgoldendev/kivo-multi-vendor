import { Test, TestingModule } from '@nestjs/testing';
import { HomeService } from './home.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  featuredProduct: {
    findMany: jest.Mock;
    deleteMany: jest.Mock;
    createMany: jest.Mock;
  };
  featuredStore: {
    findMany: jest.Mock;
    deleteMany: jest.Mock;
    createMany: jest.Mock;
  };
  product: { findMany: jest.Mock };
  store: { findMany: jest.Mock };
  $transaction: jest.Mock;
}

describe('HomeService', () => {
  let service: HomeService;
  let prismaMock: PrismaMock;

  beforeEach(async () => {
    prismaMock = {
      featuredProduct: {
        findMany: jest.fn(),
        deleteMany: jest.fn().mockReturnValue('del-prod'),
        createMany: jest.fn().mockReturnValue('create-prod'),
      },
      featuredStore: {
        findMany: jest.fn(),
        deleteMany: jest.fn().mockReturnValue('del-store'),
        createMany: jest.fn().mockReturnValue('create-store'),
      },
      product: { findMany: jest.fn() },
      store: { findMany: jest.fn() },
      $transaction: jest.fn().mockResolvedValue(undefined),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HomeService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get<HomeService>(HomeService);
  });

  describe('getFeatured — fallback path', () => {
    it('returns latest products when no featuredProduct rows exist', async () => {
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([]);
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([
        { id: 99, name: 'Newest', displayPrice: 10 },
      ]);
      prismaMock.store.findMany.mockResolvedValueOnce([]);

      const result = await service.getFeatured();

      expect(prismaMock.product.findMany).toHaveBeenCalledTimes(1);
      const calls = prismaMock.product.findMany.mock.calls as Array<
        [{ take: number; orderBy: { id: 'desc' } }]
      >;
      expect(calls[0][0].take).toBe(10);
      expect(calls[0][0].orderBy).toEqual({ id: 'desc' });
      expect(result.products).toEqual([
        { id: 99, name: 'Newest', displayPrice: 10 },
      ]);
    });

    it('returns latest ACTIVE stores when no featuredStore rows exist', async () => {
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([]);
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);
      prismaMock.store.findMany.mockResolvedValueOnce([
        { id: 1, name: 'Shop1', currentStatus: 'ACTIVE' },
      ]);

      const result = await service.getFeatured();

      const calls = prismaMock.store.findMany.mock.calls as Array<
        [{ where: { currentStatus: string }; take: number }]
      >;
      expect(calls[0][0].where.currentStatus).toBe('ACTIVE');
      expect(calls[0][0].take).toBe(4);
      expect(result.stores).toHaveLength(1);
    });
  });

  describe('getFeatured — configured path', () => {
    it('returns curated products (skips fallback) when featuredProduct rows exist', async () => {
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([
        { position: 1, product: { id: 5, name: 'Curated' } },
      ]);
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);
      prismaMock.store.findMany.mockResolvedValueOnce([]);

      const result = await service.getFeatured();

      // Product fallback findMany should NOT have been used
      expect(prismaMock.product.findMany).not.toHaveBeenCalled();
      expect(result.products).toEqual([{ id: 5, name: 'Curated' }]);
    });

    it('filters out non-ACTIVE stores from the curated featured list', async () => {
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([]);
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([
        {
          position: 1,
          store: { id: 1, name: 'Live', currentStatus: 'ACTIVE' },
        },
        {
          position: 2,
          store: { id: 2, name: 'Hidden', currentStatus: 'SUSPENDED' },
        },
        {
          position: 3,
          store: { id: 3, name: 'Pending', currentStatus: 'PENDING' },
        },
      ]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);
      prismaMock.store.findMany.mockResolvedValueOnce([]);

      const result = await service.getFeatured();

      expect(prismaMock.store.findMany).not.toHaveBeenCalled();
      expect(result.stores).toHaveLength(1);
      expect(result.stores[0].name).toBe('Live');
    });
  });

  describe('setFeaturedProducts', () => {
    it('caps the input list at MAX_PRODUCTS=10', async () => {
      const items = Array.from({ length: 25 }, (_, i) => ({
        productId: i + 1,
        position: i,
      }));
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([]);
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);
      prismaMock.store.findMany.mockResolvedValueOnce([]);

      await service.setFeaturedProducts(items);

      const calls = prismaMock.featuredProduct.createMany.mock.calls as Array<
        [{ data: { productId: number; position: number }[] }]
      >;
      expect(calls[0][0].data).toHaveLength(10);
      expect(calls[0][0].data[0].productId).toBe(1);
      expect(calls[0][0].data[9].productId).toBe(10);
    });

    it('clears existing featured rows inside a single transaction', async () => {
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([]);
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);
      prismaMock.store.findMany.mockResolvedValueOnce([]);

      await service.setFeaturedProducts([{ productId: 1, position: 0 }]);

      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
      const txCalls = prismaMock.$transaction.mock.calls as Array<[unknown[]]>;
      expect(txCalls[0][0]).toEqual(['del-prod', 'create-prod']);
    });
  });

  describe('setFeaturedStores', () => {
    it('caps the input list at MAX_STORES=4', async () => {
      const items = Array.from({ length: 10 }, (_, i) => ({
        storeId: i + 1,
        position: i,
      }));
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([]);
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);
      prismaMock.store.findMany.mockResolvedValueOnce([]);

      await service.setFeaturedStores(items);

      const calls = prismaMock.featuredStore.createMany.mock.calls as Array<
        [{ data: { storeId: number; position: number }[] }]
      >;
      expect(calls[0][0].data).toHaveLength(4);
      expect(calls[0][0].data.map((d) => d.storeId)).toEqual([1, 2, 3, 4]);
    });
  });

  describe('getFeaturedProductIds / getFeaturedStoreIds', () => {
    it('returns position-ordered product IDs', async () => {
      prismaMock.featuredProduct.findMany.mockResolvedValueOnce([
        { productId: 7 },
        { productId: 3 },
        { productId: 11 },
      ]);

      const ids = await service.getFeaturedProductIds();
      expect(ids).toEqual([7, 3, 11]);
    });

    it('returns position-ordered store IDs', async () => {
      prismaMock.featuredStore.findMany.mockResolvedValueOnce([
        { storeId: 1 },
        { storeId: 4 },
      ]);

      const ids = await service.getFeaturedStoreIds();
      expect(ids).toEqual([1, 4]);
    });
  });
});
