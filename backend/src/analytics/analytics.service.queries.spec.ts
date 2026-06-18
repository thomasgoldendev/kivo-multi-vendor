/**
 * Coverage for the AnalyticsService aggregation methods. Prisma is mocked with
 * benign group/aggregate shapes so the orchestration in getSummary and
 * getStoreSummary runs end to end.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  order: {
    count: jest.Mock;
    aggregate: jest.Mock;
    groupBy: jest.Mock;
    findMany: jest.Mock;
  };
  orderItems: { groupBy: jest.Mock };
  product: { findMany: jest.Mock; count: jest.Mock };
  store: { findMany: jest.Mock };
  user: { count: jest.Mock };
}

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = {
      order: {
        count: jest.fn().mockResolvedValue(5),
        aggregate: jest.fn().mockResolvedValue({ _sum: { totalAmount: 200 } }),
        groupBy: jest.fn().mockResolvedValue([
          {
            storeId: 1,
            status: 'PAID',
            _count: { id: 3 },
            _sum: { totalAmount: 100 },
          },
        ]),
        findMany: jest
          .fn()
          .mockResolvedValue([{ createdAt: new Date(), totalAmount: 50 }]),
      },
      orderItems: {
        groupBy: jest
          .fn()
          .mockResolvedValue([
            { productId: 1, _sum: { quantity: 5, subtotal: 100 } },
          ]),
      },
      product: {
        findMany: jest.fn().mockResolvedValue([{ id: 1, name: 'Mug' }]),
        count: jest.fn().mockResolvedValue(7),
      },
      store: {
        findMany: jest.fn().mockResolvedValue([{ id: 1, name: 'Shop' }]),
      },
      user: { count: jest.fn().mockResolvedValue(10) },
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get<AnalyticsService>(AnalyticsService);
  });

  it('mostBoughtProducts joins names and falls back to "Unknown"', async () => {
    prisma.orderItems.groupBy.mockResolvedValueOnce([
      { productId: 1, _sum: { quantity: 5 } },
      { productId: 2, _sum: { quantity: 2 } },
    ]);
    prisma.product.findMany.mockResolvedValueOnce([{ id: 1, name: 'Mug' }]);
    const res = await service.mostBoughtProducts(null);
    expect(res).toEqual([
      { productId: 1, name: 'Mug', totalSold: 5 },
      { productId: 2, name: 'Unknown', totalSold: 2 },
    ]);
  });

  it('getSummary returns the full nested shape', async () => {
    const res = await service.getSummary();
    expect(res.products).toHaveProperty('mostBoughtToday');
    expect(res.stores).toHaveProperty('topBySales');
    expect(res.overview).toHaveProperty('totalUsers', 10);
    expect(res.overview.revenueLastSevenDays).toHaveLength(7);
  });

  describe('getStoreSummary', () => {
    it('returns an empty overview when the user owns no stores', async () => {
      prisma.store.findMany.mockResolvedValueOnce([]);
      const res = await service.getStoreSummary('nobody');
      expect(res.stores).toEqual([]);
      expect(res.overview.totalOrders).toBe(0);
    });

    it('aggregates across the seller stores when present', async () => {
      const res = await service.getStoreSummary('owner-1');
      expect(res.stores).toHaveLength(1);
      expect(res.overview).toHaveProperty('totalProducts');
      expect(res.topProducts[0]).toMatchObject({ productId: 1, name: 'Mug' });
    });
  });
});
