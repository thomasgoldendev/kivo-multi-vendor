import { useAdminAnalytics } from "@/hooks/useAdminDashboard";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/auth.store";
import { BarChart3Icon } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

// Recharts needs literal color strings; we reference the theme chart tokens
// (defined per-theme in index.css) so the palette tracks light/dark.
const CHART_TOKENS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

// Pie slices can exceed the 5-token ramp, so it falls back to a fixed friendly
// spread for the overflow indices. (Data-series literals are exempt from tokens.)
const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "#a78bfa",
  "#34d399",
];

function formatCurrency(val: number) {
  return `${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND`;
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function AnalyticsPanelContent() {
  const { data, isLoading } = useAdminAnalytics();
  const isMobile = useIsMobile();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Analytics</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <p className="text-sm text-destructive py-8 text-center">
        Failed to load analytics data.
      </p>
    );
  }

  const { products, stores, overview } = data;

  if (!overview) {
    return (
      <p className="text-sm text-destructive py-8 text-center">
        Analytics data is incomplete. Please try again later.
      </p>
    );
  }

  const hasData =
    overview.totalOrdersToday > 0 ||
    overview.totalRevenueToday > 0 ||
    overview.totalUsers > 0 ||
    products.mostBoughtAllTime.length > 0 ||
    stores.topBySales.length > 0;

  if (!hasData) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Analytics</h2>
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-center">
          <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <BarChart3Icon className="size-6 text-muted-foreground" aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-medium">No analytics yet</p>
            <p className="text-sm text-muted-foreground">
              Data will appear here once there are orders and users.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Analytics</h2>

      {/* ─── Platform Overview ──────────────────────────────────────────── */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground">
          Platform Overview
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Orders Today</p>
              <p className="text-2xl font-bold sm:text-3xl">
                {overview.totalOrdersToday}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Revenue Today</p>
              <p className="text-2xl font-bold tabular-nums sm:text-3xl">
                {formatCurrency(overview.totalRevenueToday)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Total Users</p>
              <p className="text-2xl font-bold sm:text-3xl">
                {overview.totalUsers}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Revenue last 7 days line chart */}
          <SectionCard title="Revenue — Last 7 Days">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={overview.revenueLastSevenDays}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="stroke-border"
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) =>
                    new Date(d).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })
                  }
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tickFormatter={(v) => `${v} TND`}
                  tick={{ fontSize: 11 }}
                  width={60}
                />
                <Tooltip
                  formatter={(v: number) => [formatCurrency(v), "Revenue"]}
                  labelFormatter={(d) =>
                    new Date(d).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })
                  }
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke={CHART_TOKENS[0]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </SectionCard>

          {/* Orders by status pie chart */}
          <SectionCard title="Orders by Status">
            {overview.ordersByStatus.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No orders yet
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={overview.ordersByStatus}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={isMobile ? 88 : 70}
                    label={
                      isMobile
                        ? false
                        : ({ status, percent }) =>
                            `${status} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {overview.ordersByStatus.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [v, "Orders"]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </SectionCard>
        </div>
      </section>

      {/* ─── Product Analytics ──────────────────────────────────────────── */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground">
          Product Analytics
        </h3>

        <Tabs defaultValue="allTime">
          <TabsList className="max-w-full justify-start overflow-x-auto">
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="week">This Week</TabsTrigger>
            <TabsTrigger value="month">This Month</TabsTrigger>
            <TabsTrigger value="allTime">All Time</TabsTrigger>
          </TabsList>

          {(
            [
              { key: "today", data: products.mostBoughtToday },
              { key: "week", data: products.mostBoughtThisWeek },
              { key: "month", data: products.mostBoughtThisMonth },
              { key: "allTime", data: products.mostBoughtAllTime },
            ] as const
          ).map(({ key, data: pdata }) => (
            <TabsContent key={key} value={key}>
              <SectionCard title="Most Bought Products">
                {pdata.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    No data for this period
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart
                      data={pdata}
                      layout="vertical"
                      margin={{ left: 8, right: 16 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-border"
                        horizontal={false}
                      />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={isMobile ? 96 : 130}
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v: string) =>
                          v.length > (isMobile ? 12 : 18)
                    ? v.slice(0, isMobile ? 12 : 18) + "…"
                    : v
                        }
                      />
                      <Tooltip formatter={(v: number) => [v, "Units Sold"]} />
                      <Bar
                        dataKey="totalSold"
                        fill={CHART_TOKENS[0]}
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </SectionCard>
            </TabsContent>
          ))}
        </Tabs>

        <SectionCard title="Products by Revenue (All Time)">
          {products.topRevenue.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No data yet
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={products.topRevenue}
                layout="vertical"
                margin={{ left: 8, right: 16 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="stroke-border"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${v} TND`}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={isMobile ? 96 : 130}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: string) =>
                    v.length > (isMobile ? 12 : 18)
                    ? v.slice(0, isMobile ? 12 : 18) + "…"
                    : v
                  }
                />
                <Tooltip
                  formatter={(v: number) => [formatCurrency(v), "Revenue"]}
                />
                <Bar dataKey="revenue" fill={CHART_TOKENS[4]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
      </section>

      {/* ─── Store Analytics ────────────────────────────────────────────── */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground">
          Store Analytics
        </h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SectionCard title="Top Stores by Orders">
            {stores.topBySales.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No data yet
              </p>
            ) : (
              <div className="space-y-2">
                {stores.topBySales.map((s, i) => (
                  <div
                    key={s.storeId}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-6 justify-center">
                        {i + 1}
                      </Badge>
                      <span className="truncate max-w-40">{s.name}</span>
                    </div>
                    <span className="font-medium tabular-nums">
                      {s.totalOrders} orders
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Top Stores by Revenue">
            {stores.topByRevenue.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No data yet
              </p>
            ) : (
              <div className="space-y-2">
                {stores.topByRevenue.map((s, i) => (
                  <div
                    key={s.storeId}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-6 justify-center">
                        {i + 1}
                      </Badge>
                      <span className="truncate max-w-40">{s.name}</span>
                    </div>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(s.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </section>
    </div>
  );
}

export default function AnalyticsPanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Analytics</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <AnalyticsPanelContent />;
}
