import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Helpers ────────────────────────────────────────────────────────────────

  private startOf(unit: 'day' | 'week' | 'month'): Date {
    const now = new Date();
    if (unit === 'day') {
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }
    if (unit === 'week') {
      const day = now.getDay(); // 0=Sun
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      return new Date(now.getFullYear(), now.getMonth(), diff);
    }
    // month
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }

  // ─── Product Analytics ───────────────────────────────────────────────────────

  async mostBoughtProducts(
    since: Date | null,
    take = 10,
  ): Promise<{ productId: number; name: string; totalSold: number }[]> {
    const rows = await this.prisma.orderItems.groupBy({
      by: ['productId'],
      ...(since
        ? { where: { order: { createdAt: { gte: since } } } }
        : {}),
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take,
    });

    const productIds = rows.map((r) => r.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true },
    });
    const nameMap = Object.fromEntries(products.map((p) => [p.id, p.name]));

    return rows.map((r) => ({
      productId: r.productId,
      name: nameMap[r.productId] ?? 'Unknown',
      totalSold: r._sum.quantity ?? 0,
    }));
  }

  async productsWithMostRevenue(
    take = 10,
  ): Promise<{ productId: number; name: string; revenue: number }[]> {
    const rows = await this.prisma.orderItems.groupBy({
      by: ['productId'],
      _sum: { subtotal: true },
      orderBy: { _sum: { subtotal: 'desc' } },
      take,
    });

    const productIds = rows.map((r) => r.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true },
    });
    const nameMap = Object.fromEntries(products.map((p) => [p.id, p.name]));

    return rows.map((r) => ({
      productId: r.productId,
      name: nameMap[r.productId] ?? 'Unknown',
      revenue: r._sum.subtotal ?? 0,
    }));
  }

  // ─── Store Analytics ─────────────────────────────────────────────────────────

  async topStoresBySales(
    take = 10,
  ): Promise<{ storeId: number; name: string; totalOrders: number }[]> {
    const rows = await this.prisma.order.groupBy({
      by: ['storeId'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take,
    });

    const storeIds = rows.map((r) => r.storeId);
    const stores = await this.prisma.store.findMany({
      where: { id: { in: storeIds } },
      select: { id: true, name: true },
    });
    const nameMap = Object.fromEntries(stores.map((s) => [s.id, s.name]));

    return rows.map((r) => ({
      storeId: r.storeId,
      name: nameMap[r.storeId] ?? 'Unknown',
      totalOrders: r._count.id,
    }));
  }

  async topStoresByRevenue(
    take = 10,
  ): Promise<{ storeId: number; name: string; revenue: number }[]> {
    const rows = await this.prisma.order.groupBy({
      by: ['storeId'],
      _sum: { totalAmount: true },
      orderBy: { _sum: { totalAmount: 'desc' } },
      take,
    });

    const storeIds = rows.map((r) => r.storeId);
    const stores = await this.prisma.store.findMany({
      where: { id: { in: storeIds } },
      select: { id: true, name: true },
    });
    const nameMap = Object.fromEntries(stores.map((s) => [s.id, s.name]));

    return rows.map((r) => ({
      storeId: r.storeId,
      name: nameMap[r.storeId] ?? 'Unknown',
      revenue: r._sum.totalAmount ?? 0,
    }));
  }

  // ─── Platform Overview ───────────────────────────────────────────────────────

  async platformOverview(): Promise<{
    totalOrdersToday: number;
    totalRevenueToday: number;
    totalUsers: number;
    ordersByStatus: { status: string; count: number }[];
    revenueLastSevenDays: { date: string; revenue: number }[];
  }> {
    const todayStart = this.startOf('day');

    const [ordersToday, revenueToday, totalUsers, allStatuses] =
      await Promise.all([
        this.prisma.order.count({
          where: { createdAt: { gte: todayStart } },
        }),
        this.prisma.order.aggregate({
          where: { createdAt: { gte: todayStart } },
          _sum: { totalAmount: true },
        }),
        this.prisma.user.count(),
        this.prisma.order.groupBy({
          by: ['status'],
          _count: { id: true },
        }),
      ]);

    const ordersByStatus = allStatuses.map((r) => ({
      status: r.status as string,
      count: r._count.id,
    }));

    // Revenue for last 7 days (day by day)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true, totalAmount: true },
    });

    // Group by day
    const dayMap: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      dayMap[d.toISOString().slice(0, 10)] = 0;
    }
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      if (key in dayMap) dayMap[key] += o.totalAmount;
    }

    const revenueLastSevenDays = Object.entries(dayMap).map(
      ([date, revenue]) => ({ date, revenue }),
    );

    return {
      totalOrdersToday: ordersToday,
      totalRevenueToday: revenueToday._sum.totalAmount ?? 0,
      totalUsers,
      ordersByStatus,
      revenueLastSevenDays,
    };
  }

  // ─── Full Summary ────────────────────────────────────────────────────────────

  async getSummary() {
    const [
      mostBoughtToday,
      mostBoughtAllTime,
      mostBoughtThisWeek,
      mostBoughtThisMonth,
      topRevProduct,
      topStoresBySales,
      topStoresByRevenue,
      overview,
    ] = await Promise.all([
      this.mostBoughtProducts(this.startOf('day')),
      this.mostBoughtProducts(null),
      this.mostBoughtProducts(this.startOf('week')),
      this.mostBoughtProducts(this.startOf('month')),
      this.productsWithMostRevenue(),
      this.topStoresBySales(),
      this.topStoresByRevenue(),
      this.platformOverview(),
    ]);

    return {
      products: {
        mostBoughtToday,
        mostBoughtAllTime,
        mostBoughtThisWeek,
        mostBoughtThisMonth,
        topRevenue: topRevProduct,
      },
      stores: {
        topBySales: topStoresBySales,
        topByRevenue: topStoresByRevenue,
      },
      overview,
    };
  }
}
