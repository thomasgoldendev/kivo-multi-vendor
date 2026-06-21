import { Link } from "react-router-dom";
import { useMySellerApplication } from "@/hooks/useSellerApplication";
import { useAuthStore } from "@/stores/auth.store";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { APPLICATION_STATUS_BADGE } from "@/lib/status-badge";
import { StatusBadge } from "@/components/StatusBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import ProfilePanel from "@/components/profile/ProfilePanel";
import MyOrdersHistory from "@/components/orders/MyOrdersHistory";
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

// State is carried by the icon + label + StatusBadge tone, never by a
// decorative banner tint — the surface itself stays a quiet, token-based card
// in both themes (no walls of coloured boxes). The `iconClass` keeps a
// conventional status hue on the glyph alone so meaning survives for
// colour-blind users via the icon shape and accompanying label.
const STATUS_CONFIG = {
  PENDING: {
    label: "Under Review",
    description:
      "Your application has been submitted and is currently being reviewed by our team. We'll notify you within 2–3 business days.",
    icon: ClockIcon,
    iconClass: "text-yellow-600 dark:text-yellow-400",
  },
  APPROVED: {
    label: "Approved",
    description:
      "Congratulations! Your seller application was approved. Your account has been upgraded to Seller. Go to your dashboard to set up your store!",
    icon: CheckCircle2Icon,
    iconClass: "text-green-600 dark:text-green-400",
  },
  REJECTED: {
    label: "Rejected",
    description:
      "Unfortunately, your application was not approved at this time.",
    icon: XCircleIcon,
    iconClass: "text-destructive",
  },
  MORE_INFO_REQUESTED: {
    label: "More Info Needed",
    description:
      "Our team needs additional information before processing your application. Please check the note below.",
    icon: MessageSquareIcon,
    iconClass: "text-blue-600 dark:text-blue-400",
  },
} as const;

export default function CustomerDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: application, isLoading } = useMySellerApplication();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-3xl w-full px-6 py-12">
        <h1 className="text-2xl font-bold tracking-tight mb-1">My Account</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Welcome back, {user?.name ?? "there"}.
        </p>

        <Separator className="mb-8" />

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="mb-8">
            <TabsTrigger value="profile">
              <UserIcon className="h-4 w-4" aria-hidden="true" /> Profile
            </TabsTrigger>
            <TabsTrigger value="orders">
              <ShoppingBagIcon className="h-4 w-4" aria-hidden="true" /> Orders
            </TabsTrigger>
            <TabsTrigger value="seller">
              <StoreIcon className="h-4 w-4" aria-hidden="true" /> Seller
              Application
            </TabsTrigger>
          </TabsList>

          {/* ── Profile ── */}
          <TabsContent value="profile">
            <ProfilePanel />
          </TabsContent>

          {/* ── Order History ── */}
          <TabsContent value="orders">
            <section>
              <div className="flex items-center gap-2 mb-4">
                <ShoppingBagIcon
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 className="font-semibold">Order History</h2>
              </div>
              <MyOrdersHistory />
            </section>
          </TabsContent>

          {/* ── Seller Application Status ── */}
          <TabsContent value="seller">
            <section>
              <div className="flex items-center gap-2 mb-4">
                <StoreIcon
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 className="font-semibold">Seller Application</h2>
              </div>

              {isLoading ? (
                <div className="rounded-lg border p-6 space-y-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-full max-w-md" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ) : application && STATUS_CONFIG[application.status] ? (
                (() => {
                  const config = STATUS_CONFIG[application.status];
                  const Icon = config.icon;
                  return (
                    <div className="rounded-lg border bg-card p-6 space-y-4 shadow-sm">
                      <div className="flex items-start gap-3">
                        <Icon
                          className={`h-5 w-5 mt-0.5 shrink-0 ${config.iconClass}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="font-semibold text-sm">
                              {config.label}
                            </span>
                            <StatusBadge
                              spec={APPLICATION_STATUS_BADGE[application.status]}
                            />
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {config.description}
                          </p>
                          {application.adminNote && (
                            <div className="mt-3 rounded-md bg-muted/50 border px-4 py-3">
                              <p className="text-xs font-semibold mb-1">
                                Admin note
                              </p>
                              <p className="text-sm wrap-break-word">
                                {application.adminNote}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-xs text-muted-foreground pt-3 border-t">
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
                <div className="rounded-lg border bg-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-sm">Become a Seller</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Apply to open your own store and start selling on our
                      platform.
                    </p>
                  </div>
                  <Button asChild className="shrink-0">
                    <Link to="/become-a-seller/rules">
                      Apply Now
                      <ArrowRightIcon
                        className="ml-1 h-3.5 w-3.5"
                        aria-hidden="true"
                      />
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
