import { api } from "@/lib/axios";

export type ProductStat = {
  productId: number;
  name: string;
  totalSold: number;
};

export type ProductRevStat = {
  productId: number;
  name: string;
  revenue: number;
};

export type StoreSalesStat = {
  storeId: number;
  name: string;
  totalOrders: number;
};

export type StoreRevStat = {
  storeId: number;
  name: string;
  revenue: number;
};

export type OrderStatusStat = {
  status: string;
  count: number;
};

export type DayRevenue = {
  date: string;
  revenue: number;
};

export type AnalyticsSummary = {
  products: {
    mostBoughtToday: ProductStat[];
    mostBoughtAllTime: ProductStat[];
    mostBoughtThisWeek: ProductStat[];
    mostBoughtThisMonth: ProductStat[];
    topRevenue: ProductRevStat[];
  };
  stores: {
    topBySales: StoreSalesStat[];
    topByRevenue: StoreRevStat[];
  };
  overview: {
    totalOrdersToday: number;
    totalRevenueToday: number;
    totalUsers: number;
    ordersByStatus: OrderStatusStat[];
    revenueLastSevenDays: DayRevenue[];
  };
};

export const analyticsApi = {
  getSummary: () =>
    api.get<AnalyticsSummary>("/analytics").then((r) => r.data),
};
