import { useSellerAnalytics } from "@/hooks/useAdminDashboard";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/auth.store";
import { useIsMobile } from "@/hooks/use-mobile";

// Recharts needs literal color values; we point them at the theme's chart
// tokens (var(--chart-N)) so the palette stays on-brand and theme-aware in
// both light and dark instead of hardcoded hex.
const CHART_TOKENS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function formatCurrency(val: number) {
  return `${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND`;
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-sm text-muted-foreground font-medium">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
      </CardContent>
    </Card>
  );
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

function StoreAnalyticsPanelContent() {
  const { data, isLoading, isError } = useSellerAnalytics();
  const isMobile = useIsMobile();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Loading analytics…
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex items-center justify-center h-64 text-destructive">
        Failed to load analytics.
      </div>
    );
  }

  const {
    overview,
    stores = [],
    topProducts = [],
  } = data ?? {};

  if (!overview) {
    return (
      <div className="flex items-center justify-center h-64 text-destructive">
        Failed to load analytics.
      </div>
    );
  }

  const safeOrdersByStatus = overview.ordersByStatus ?? [];
  const safeRevenueLastSevenDays = overview.revenueLastSevenDays ?? [];

  if (stores.length === 0) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">My Stores Analytics</h2>
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-16 text-center text-muted-foreground">
          <p className="text-base font-medium text-foreground">No stores yet</p>
          <p className="text-sm">
            Create a store to start seeing your analytics here.
          </p>
        </div>
      </div>
    );
  }

  const hasData =
    overview.totalOrders > 0 ||
    overview.totalRevenue > 0 ||
    overview.totalProducts > 0;

  if (!hasData) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">My Stores Analytics</h2>
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-16 text-center text-muted-foreground">
          <p className="text-base font-medium text-foreground">
            No analytics yet
          </p>
          <p className="text-sm">
            Data will appear here once your stores have orders and products.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">My Stores Analytics</h2>
        <p className="text-sm text-muted-foreground">
          Orders, revenue, and product performance across your stores.
        </p>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Orders" value={overview.totalOrders} />
        <StatCard
          label="Total Revenue"
          value={formatCurrency(overview.totalRevenue)}
        />
        <StatCard label="Total Products" value={overview.totalProducts} />
        <StatCard label="Orders Today" value={overview.ordersToday} />
        <StatCard
          label="Revenue Today"
          value={formatCurrency(overview.revenueTodayAgg)}
        />
      </div>

      <Tabs defaultValue="revenue">
        <TabsList className="max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="revenue">Revenue (7 days)</TabsTrigger>
          <TabsTrigger value="status">Orders by Status</TabsTrigger>
          <TabsTrigger value="products">Top Products</TabsTrigger>
          {stores.length > 1 && (
            <TabsTrigger value="stores">Per-Store Breakdown</TabsTrigger>
          )}
        </TabsList>

        {/* Revenue last 7 days */}
        <TabsContent value="revenue">
          <SectionCard title="Revenue — Last 7 Days">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={safeRevenueLastSevenDays}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(d) =>
                    new Date(d).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })
                  }
                  minTickGap={16}
                />
                <YAxis
                  tickFormatter={(v) => `${v} TND`}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </SectionCard>
        </TabsContent>

        {/* Orders by status pie */}
        <TabsContent value="status">
          <SectionCard title="Orders by Status">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={safeOrdersByStatus}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={isMobile ? 92 : 110}
                  label={
                    isMobile
                      ? false
                      : ({ status, percent }) =>
                          `${status} (${(percent * 100).toFixed(0)}%)`
                  }
                >
                  {safeOrdersByStatus.map((_, i) => (
                    <Cell key={i} fill={CHART_TOKENS[i % CHART_TOKENS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </SectionCard>
        </TabsContent>

        {/* Top products */}
        <TabsContent value="products">
          <SectionCard title="Top 10 Products">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={topProducts}
                layout="vertical"
                margin={{ left: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={isMobile ? 96 : 140}
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v: string) =>
                    v.length > (isMobile ? 12 : 20)
                      ? v.slice(0, isMobile ? 12 : 20) + "…"
                      : v
                  }
                />
                <Tooltip
                  formatter={(v: number, name: string) =>
                    name === "revenue" ? formatCurrency(v) : v
                  }
                />
                <Legend />
                <Bar
                  dataKey="totalSold"
                  name="Units Sold"
                  fill="var(--chart-1)"
                />
                <Bar
                  dataKey="revenue"
                  name="Revenue (TND)"
                  fill="var(--chart-5)"
                />
              </BarChart>
            </ResponsiveContainer>
          </SectionCard>
        </TabsContent>

        {/* Per-store breakdown (only when seller has multiple stores) */}
        {stores.length > 1 && (
          <TabsContent value="stores">
            <SectionCard title="Per-Store Breakdown">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2 text-left font-medium">Store</th>
                      <th className="py-2 text-right font-medium">Orders</th>
                      <th className="py-2 text-right font-medium">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stores.map((s) => (
                      <tr key={s.storeId} className="border-b last:border-0">
                        <td className="py-2">{s.name}</td>
                        <td className="py-2 text-right">{s.totalOrders}</td>
                        <td className="py-2 text-right">
                          {formatCurrency(s.totalRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

export default function StoreAnalyticsPanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "SELLER") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Store Analytics</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <StoreAnalyticsPanelContent />;
}
