import { useState } from "react";
import { Link } from "react-router-dom";
import { useMySellerApplication } from "@/hooks/useSellerApplication";
import { useMyOrders } from "@/hooks/useMyOrders";
import { useAuthStore } from "@/stores/auth.store";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { TablePagination } from "@/components/ui/table-pagination";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type { OrderStatus } from "@/types";
import {
  StoreIcon,
  ClockIcon,
  CheckCircle2Icon,
  XCircleIcon,
  MessageSquareIcon,
  ArrowRightIcon,
  ShoppingBagIcon,
  UserIcon,
} from "lucide-react";

const STATUS_CONFIG = {
  PENDING: {
    label: "Under Review",
    description:
      "Your application has been submitted and is currently being reviewed by our team. We'll notify you within 2–3 business days.",
    icon: ClockIcon,
    badgeClass: "bg-yellow-100 text-yellow-800 border-yellow-200",
    bannerClass: "border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20",
  },
  APPROVED: {
    label: "Approved",
    description:
      "Congratulations! Your seller application was approved. Your account has been upgraded to Seller. Go to your dashboard to set up your store!",
    icon: CheckCircle2Icon,
    badgeClass: "bg-green-100 text-green-800 border-green-200",
    bannerClass: "border-green-200 bg-green-50 dark:bg-green-950/20",
  },
  REJECTED: {
    label: "Rejected",
    description:
      "Unfortunately, your application was not approved at this time.",
    icon: XCircleIcon,
    badgeClass: "bg-red-100 text-red-800 border-red-200",
    bannerClass: "border-red-200 bg-red-50 dark:bg-red-950/20",
  },
  MORE_INFO_REQUESTED: {
    label: "More Info Needed",
    description:
      "Our team needs additional information before processing your application. Please check the note below.",
    icon: MessageSquareIcon,
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    bannerClass: "border-blue-200 bg-blue-50 dark:bg-blue-950/20",
  },
} as const;

const ORDER_STATUS_BADGE: Record<
  OrderStatus,
  { label: string; class: string }
> = {
  PENDING: { label: "Pending", class: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  CONFIRMED: { label: "Confirmed", class: "bg-blue-100 text-blue-800 border-blue-200" },
  PROCESSING: { label: "Processing", class: "bg-purple-100 text-purple-800 border-purple-200" },
  SHIPPED: { label: "Shipped", class: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  DELIVERED: { label: "Delivered", class: "bg-green-100 text-green-800 border-green-200" },
  CANCELLED: { label: "Cancelled", class: "bg-red-100 text-red-800 border-red-200" },
  REFUNDED: { label: "Refunded", class: "bg-gray-100 text-gray-800 border-gray-200" },
};

export default function CustomerDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: application, isLoading } = useMySellerApplication();
  const [ordersPage, setOrdersPage] = useState(1);
  const { data: ordersResult, isLoading: ordersLoading } =
    useMyOrders(ordersPage);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-3xl w-full px-6 py-12">
        <h1 className="text-2xl font-bold mb-1">My Account</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Welcome back, {user?.name ?? "there"}.
        </p>

        <Separator className="mb-8" />

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="mb-8">
            <TabsTrigger value="profile">
              <UserIcon className="h-4 w-4" /> Profile
            </TabsTrigger>
            <TabsTrigger value="orders">
              <ShoppingBagIcon className="h-4 w-4" /> Orders
            </TabsTrigger>
            <TabsTrigger value="seller">
              <StoreIcon className="h-4 w-4" /> Seller Application
            </TabsTrigger>
          </TabsList>

          {/* ── Profile (placeholder — filled in the next slice) ── */}
          <TabsContent value="profile">
            <section>
              <div className="flex items-center gap-2 mb-4">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-semibold">Profile</h2>
              </div>
              <div className="rounded-lg border p-6 text-sm text-muted-foreground">
                Your profile details will appear here soon.
              </div>
            </section>
          </TabsContent>

          {/* ── Order History ── */}
          <TabsContent value="orders">
            <section>
              <div className="flex items-center gap-2 mb-4">
                <ShoppingBagIcon className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-semibold">Order History</h2>
              </div>

              {ordersLoading ? (
                <div className="rounded-lg border p-6 text-sm text-muted-foreground">
                  Loading…
                </div>
              ) : ordersResult && ordersResult.data.length > 0 ? (
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                          Order
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                          Store
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                          Date
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                          Total
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {ordersResult.data.map((order) => {
                        const badge = ORDER_STATUS_BADGE[order.status];
                        return (
                          <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3 font-mono text-xs">
                              #{order.id}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {order.store?.name ?? "—"}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                              {new Date(order.createdAt).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric", year: "numeric" },
                              )}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              ${Number(order.totalAmount).toFixed(2)}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant="outline"
                                className={`text-xs ${badge.class}`}
                              >
                                {badge.label}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {ordersResult.meta.totalPages > 1 && (
                    <div className="px-4 py-3 border-t bg-muted/20">
                      <TablePagination
                        page={ordersPage}
                        totalPages={ordersResult.meta.totalPages}
                        onPageChange={setOrdersPage}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border p-6 text-sm text-muted-foreground">
                  You haven't placed any orders yet.
                </div>
              )}
            </section>
          </TabsContent>

          {/* ── Seller Application Status ── */}
          <TabsContent value="seller">
            <section>
              <div className="flex items-center gap-2 mb-4">
                <StoreIcon className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-semibold">Seller Application</h2>
              </div>

              {isLoading ? (
                <div className="rounded-lg border p-6 text-sm text-muted-foreground">
                  Loading…
                </div>
              ) : application && STATUS_CONFIG[application.status] ? (
                (() => {
                  const config = STATUS_CONFIG[application.status];
                  const Icon = config.icon;
                  return (
                    <div
                      className={`rounded-lg border p-6 space-y-4 ${config.bannerClass}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <Icon className="h-5 w-5 mt-0.5 shrink-0" />
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-sm">
                                {config.label}
                              </span>
                              <Badge
                                variant="outline"
                                className={`text-xs ${config.badgeClass}`}
                              >
                                {application.status.replace(/_/g, " ")}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {config.description}
                            </p>
                            {application.adminNote && (
                              <div className="mt-3 rounded-md bg-background/60 border px-4 py-3">
                                <p className="text-xs font-semibold mb-1">
                                  Admin Note:
                                </p>
                                <p className="text-sm">{application.adminNote}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-muted-foreground pt-1 border-t">
                        Submitted on{" "}
                        {new Date(application.createdAt).toLocaleDateString(
                          "en-US",
                          { year: "numeric", month: "long", day: "numeric" },
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : (
                // No application yet
                <div className="rounded-lg border p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">Become a Seller</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Apply to open your own store and start selling on our
                      platform.
                    </p>
                  </div>
                  <Button asChild className="shrink-0">
                    <Link to="/become-a-seller/rules">
                      Apply Now <ArrowRightIcon className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              )}
            </section>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
