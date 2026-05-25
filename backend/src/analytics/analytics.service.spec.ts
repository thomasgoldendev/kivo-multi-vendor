import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  orderItems: { groupBy: jest.Mock };
  order: {
    count: jest.Mock;
    aggregate: jest.Mock;
    groupBy: jest.Mock;
    findMany: jest.Mock;
  };
  product: { count: jest.Mock; findMany: jest.Mock };
  store: { findMany: jest.Mock };
  user: { count: jest.Mock };
}

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let prismaMock: PrismaMock;

  beforeEach(async () => {
    prismaMock = {
      orderItems: { groupBy: jest.fn() },
      order: {
        count: jest.fn(),
        aggregate: jest.fn(),
        groupBy: jest.fn(),
        findMany: jest.fn(),
      },
      product: { count: jest.fn(), findMany: jest.fn() },
      store: { findMany: jest.fn() },
      user: { count: jest.fn() },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get<AnalyticsService>(AnalyticsService);
  });

  describe('mostBoughtProducts', () => {
    it('joins product names onto groupBy rows', async () => {
      prismaMock.orderItems.groupBy.mockResolvedValueOnce([
        { productId: 1, _sum: { quantity: 50 } },
        { productId: 2, _sum: { quantity: 20 } },
      ]);
      prismaMock.product.findMany.mockResolvedValueOnce([
        { id: 1, name: 'Mug' },
        { id: 2, name: 'Hat' },
      ]);

      const result = await service.mostBoughtProducts(null);

      expect(result).toEqual([
        { productId: 1, name: 'Mug', totalSold: 50 },
        { productId: 2, name: 'Hat', totalSold: 20 },
      ]);
    });

    it('emits "Unknown" when a product row has no matching name (deleted product)', async () => {
      prismaMock.orderItems.groupBy.mockResolvedValueOnce([
        { productId: 99, _sum: { quantity: 5 } },
      ]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);

      const result = await service.mostBoughtProducts(null);
      expect(result[0].name).toBe('Unknown');
      expect(result[0].totalSold).toBe(5);
    });

    it('emits 0 when groupBy returns null _sum.quantity', async () => {
      prismaMock.orderItems.groupBy.mockResolvedValueOnce([
        { productId: 1, _sum: { quantity: null } },
      ]);
      prismaMock.product.findMany.mockResolvedValueOnce([{ id: 1, name: 'A' }]);

      const result = await service.mostBoughtProducts(null);
      expect(result[0].totalSold).toBe(0);
    });

    it('passes a since filter through to groupBy when provided', async () => {
      const since = new Date('2026-05-01');
      prismaMock.orderItems.groupBy.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);

      await service.mostBoughtProducts(since);

      const calls = prismaMock.orderItems.groupBy.mock.calls as Array<
        [{ where?: { order: { createdAt: { gte: Date } } } }]
      >;
      expect(calls[0][0].where?.order.createdAt.gte).toBe(since);
    });

    it('omits the where clause entirely when since is null', async () => {
      prismaMock.orderItems.groupBy.mockResolvedValueOnce([]);
      prismaMock.product.findMany.mockResolvedValueOnce([]);

      await service.mostBoughtProducts(null);

      const calls = prismaMock.orderItems.groupBy.mock.calls as Array<
        [{ where?: unknown }]
      >;
      expect(calls[0][0].where).toBeUndefined();
    });
  });

  describe('topStoresBySales / topStoresByRevenue', () => {
    it('joins store names and reports order counts', async () => {
      prismaMock.order.groupBy.mockResolvedValueOnce([
        { storeId: 10, _count: { id: 7 } },
      ]);
      prismaMock.store.findMany.mockResolvedValueOnce([
        { id: 10, name: 'Shop10' },
      ]);

      const result = await service.topStoresBySales();
      expect(result).toEqual([{ storeId: 10, name: 'Shop10', totalOrders: 7 }]);
    });

    it('emits 0 revenue when aggregate returns null _sum', async () => {
      prismaMock.order.groupBy.mockResolvedValueOnce([
        { storeId: 10, _sum: { totalAmount: null } },
      ]);
      prismaMock.store.findMany.mockResolvedValueOnce([
        { id: 10, name: 'Shop10' },
      ]);

      const result = await service.topStoresByRevenue();
      expect(result[0].revenue).toBe(0);
    });
  });

  describe('getStoreSummary', () => {
    it('short-circuits with zeroed summary when the seller owns no stores', async () => {
      prismaMock.store.findMany.mockResolvedValueOnce([]);

      const result = await service.getStoreSummary('seller-1');

      expect(result.stores).toEqual([]);
      expect(result.overview.totalOrders).toBe(0);
      expect(result.overview.totalRevenue).toBe(0);
      expect(result.overview.totalProducts).toBe(0);
      // None of the downstream aggregates should fire
      expect(prismaMock.order.count).not.toHaveBeenCalled();
      expect(prismaMock.orderItems.groupBy).not.toHaveBeenCalled();
    });
  });
});
