import {
  LayoutDashboardIcon,
  TagIcon,
  ShoppingBagIcon,
  TagsIcon,
  StoreIcon,
  UsersIcon,
  ClipboardListIcon,
  ShoppingCartIcon,
  LogOutIcon,
  PackageIcon,
  StoreIcon as MarketplaceIcon,
  Users2Icon,
  HouseIcon,
  LayoutIcon,
  BarChart2Icon,
  CrownIcon,
  SettingsIcon,
  PaintbrushIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { useAdminStore, type AdminTab } from "@/stores/admin.store";
import { useAuthStore } from "@/stores/auth.store";
import type { UserRole } from "@/types";
import { ADMIN_ONLY, SELLER_ONLY } from "@/constants/enums";
import { signOut } from "@/lib/auth-client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useIsPremium } from "@/hooks/useIsPremium";
import { usePlatformSettings } from "@/hooks/usePlatformLogo";

const NAV_GROUPS: {
  label: string;
  icon: React.ElementType;
  items: {
    tab: AdminTab;
    label: string;
    icon: React.ElementType;
    roles?: readonly UserRole[];
  }[];
}[] = [
  {
    label: "Catalog",
    icon: PackageIcon,
    items: [
      {
        tab: "categories",
        label: "Categories",
        icon: LayoutDashboardIcon,
        roles: ADMIN_ONLY,
      },
      {
        tab: "subcategories",
        label: "Subcategories",
        icon: TagIcon,
        roles: ADMIN_ONLY,
      },
      { tab: "products", label: "Products", icon: ShoppingBagIcon },
      {
        tab: "product-tags",
        label: "Product Tags",
        icon: TagsIcon,
        roles: ADMIN_ONLY,
      },
    ],
  },
  {
    label: "Marketplace",
    icon: MarketplaceIcon,
    items: [
      { tab: "stores", label: "Stores", icon: StoreIcon },
      {
        tab: "store-status-logs",
        label: "Status Logs",
        icon: ClipboardListIcon,
      },
      {
        tab: "customize",
        label: "Customize",
        icon: PaintbrushIcon,
        roles: SELLER_ONLY,
      },
    ],
  },
  {
    label: "People",
    icon: Users2Icon,
    items: [
      { tab: "users", label: "Users", icon: UsersIcon, roles: ADMIN_ONLY },
    ],
  },
  {
    label: "Commerce",
    icon: ShoppingCartIcon,
    items: [{ tab: "orders", label: "Orders", icon: ShoppingCartIcon }],
  },
  {
    label: "Insights",
    icon: BarChart2Icon,
    items: [
      {
        tab: "analytics",
        label: "Analytics",
        icon: BarChart2Icon,
        roles: ADMIN_ONLY,
      },
      {
        tab: "store-analytics",
        label: "My Store Analytics",
        icon: BarChart2Icon,
        roles: SELLER_ONLY,
      },
    ],
  },
  {
    label: "Configuration",
    icon: SettingsIcon,
    items: [
      {
        tab: "home-page",
        label: "Home Page",
        icon: LayoutIcon,
        roles: ADMIN_ONLY,
      },
      {
        tab: "settings",
        label: "Settings",
        icon: SettingsIcon,
        roles: ADMIN_ONLY,
      },
    ],
  },
];

export default function AdminSidebar() {
  const activeTab = useAdminStore((s) => s.activeTab);
  const setActiveTab = useAdminStore((s) => s.setActiveTab);
  const user = useAuthStore((s) => s.user);
  const clearUser = useAuthStore((s) => s.clearUser);
  const navigate = useNavigate();
  const role = user?.role ?? "CUSTOMER";

  const { isPremium: isPremiumActive, isLoading: premiumLoading } =
    useIsPremium();
  const { platformName, logoUrl } = usePlatformSettings();

  const filteredGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.roles || item.roles.includes(role),
    ),
  })).filter((group) => group.items.length > 0);

  const handleSignOut = async () => {
    await signOut();
    clearUser();
    navigate("/");
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          {logoUrl && (
            <img
              src={logoUrl}
              alt="Logo"
              className="h-7 w-auto object-contain shrink-0"
            />
          )}
          <h1 className="text-lg font-bold truncate">
            {role === "ADMIN"
              ? `${platformName} Admin`
              : `${platformName} Dashboard`}
          </h1>
        </div>
        {user && (
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        )}
      </SidebarHeader>
      <SidebarContent>
        {filteredGroups.map(({ label, items }) => (
          <SidebarGroup key={label}>
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map(({ tab, label: itemLabel, icon: Icon }) => (
                  <SidebarMenuItem key={tab}>
                    <SidebarMenuButton
                      isActive={activeTab === tab}
                      onClick={() => setActiveTab(tab)}
                    >
                      <Icon />
                      <span>{itemLabel}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
        {role === "SELLER" && !premiumLoading && !isPremiumActive && (
          <div className="mx-3 my-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950 p-3">
            <div className="flex items-center gap-2 mb-1">
              <CrownIcon className="size-4 text-amber-500" />
              <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                Go Premium
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Unlock all templates and remove product limits.
            </p>
            <Button
              size="sm"
              className="w-full bg-amber-500 hover:bg-amber-600 text-white"
              onClick={() => navigate("/upgrade")}
            >
              Upgrade Now
            </Button>
          </div>
        )}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => navigate("/")}>
                  <HouseIcon className="size-4" />
                  <span>Home</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={handleSignOut}>
                  <LogOutIcon />
                  <span>Sign Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
