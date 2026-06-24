import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { useAdminStore } from "@/stores/admin.store";
import { useNotificationStream } from "@/hooks/useNotifications";
import NotificationBell from "@/components/NotificationBell";

import AdminSidebar from "../../../components/AdminSidebar";
import AiChatFab from "../../../components/AiChatFab";
import CategoriesPanel from "./panels/CategoriesPanel";
import SubCategoriesPanel from "./panels/SubCategoriesPanel";
import ProductsPanel from "./panels/ProductsPanel";
import VerificationPanel from "./panels/VerificationPanel";
import ProductTagsPanel from "./panels/ProductTagsPanel";
import StoresPanel from "./panels/StoresPanel";
import UsersPanel from "./panels/UsersPanel";
import StoreStatusLogsPanel from "./panels/StoreStatusLogsPanel";
import OrdersPanel from "./panels/OrdersPanel";
import HomePagePanel from "./panels/HomePagePanel";
import AnalyticsPanel from "./panels/AnalyticsPanel";
import StoreAnalyticsPanel from "./panels/StoreAnalyticsPanel";
import SettingsPanel from "./panels/SettingsPanel";
import CustomizePanel from "./panels/CustomizePanel";
import SalePanel from "./panels/SalePanel";
import ProfilePanel from "@/components/profile/ProfilePanel";
import MyPurchasesPanel from "../seller/MyPurchasesPanel";

import { type AdminTab } from "@/stores/admin.store";

const PANELS: Record<AdminTab, React.ElementType> = {
  categories: CategoriesPanel,
  subcategories: SubCategoriesPanel,
  products: ProductsPanel,
  "product-tags": ProductTagsPanel,
  verification: VerificationPanel,
  stores: StoresPanel,
  users: UsersPanel,
  "store-status-logs": StoreStatusLogsPanel,
  orders: OrdersPanel,
  "home-page": HomePagePanel,
  analytics: AnalyticsPanel,
  "store-analytics": StoreAnalyticsPanel,
  settings: SettingsPanel,
  customize: CustomizePanel,
  sale: SalePanel,
  profile: ProfilePanel,
  "my-purchases": MyPurchasesPanel,
};

export default function AdminDashboard() {
  const activeTab = useAdminStore((s) => s.activeTab);
  const ActivePanel = PANELS[activeTab];

  useNotificationStream();

  return (
    <SidebarProvider>
      <AdminSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-6" />
          <h2 className="flex-1 truncate text-sm">
            <span className="text-muted-foreground">Dashboard</span>
            <span className="px-1.5 text-muted-foreground/50">/</span>
            <span className="font-semibold capitalize">
              {activeTab.replace(/-/g, " ")}
            </span>
          </h2>
          <NotificationBell />
        </header>
        <main className="flex-1 p-4 sm:p-6">
          <ActivePanel />
        </main>
        <AiChatFab />
      </SidebarInset>
    </SidebarProvider>
  );
}
