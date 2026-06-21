import {
  LayoutDashboardIcon,
  TagIcon,
  ShoppingBagIcon,
  TagsIcon,
  StoreIcon,
  ClipboardListIcon,
  ShoppingCartIcon,
  LogOutIcon,
  PackageIcon,
  StoreIcon as MarketplaceIcon,
  HouseIcon,
  BarChart2Icon,
  SettingsIcon,
  PaintbrushIcon,
  ShieldCheckIcon,
  UsersIcon,
  CrownIcon,
  BadgePercentIcon,
  UserIcon,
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
import { ThemeToggle } from "@/components/ThemeToggle";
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
  // ── Seller-only group ──────────────────────────────────
  {
    label: "My Store",
    icon: StoreIcon,
    items: [
      {
        tab: "stores",
        label: "My Store",
        icon: StoreIcon,
        roles: SELLER_ONLY,
      },
      {
        tab: "products",
        label: "Products",
        icon: ShoppingBagIcon,
        roles: SELLER_ONLY,
      },
      {
        tab: "orders",
        label: "Orders",
        icon: ShoppingCartIcon,
        roles: SELLER_ONLY,
      },
      {
        tab: "store-status-logs",
        label: "Status History",
        icon: ClipboardListIcon,
        roles: SELLER_ONLY,
      },
      {
        tab: "store-analytics",
        label: "Analytics",
        icon: BarChart2Icon,
        roles: SELLER_ONLY,
      },
      {
        tab: "customize",
        label: "Customize",
        icon: PaintbrushIcon,
        roles: SELLER_ONLY,
      },
      {
        tab: "sale",
        label: "Sale",
        icon: BadgePercentIcon,
        roles: SELLER_ONLY,
      },
    ],
  },
  // ── Seller account group ───────────────────────────────
  {
    label: "Account",
    icon: UserIcon,
    items: [
      {
        tab: "profile",
        label: "Profile",
        icon: UserIcon,
        roles: SELLER_ONLY,
      },
      {
        tab: "my-purchases",
        label: "My Purchases",
        icon: ShoppingBagIcon,
        roles: SELLER_ONLY,
      },
    ],
  },
  // ── Admin groups ───────────────────────────────────────
  {
    label: "Products",
    icon: PackageIcon,
    items: [
      {
        tab: "products",
        label: "All Products",
        icon: ShoppingBagIcon,
        roles: ADMIN_ONLY,
      },
      {
        tab: "verification",
        label: "Verification",
        icon: ShieldCheckIcon,
        roles: ADMIN_ONLY,
      },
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
      { tab: "product-tags", label: "Tags", icon: TagsIcon, roles: ADMIN_ONLY },
    ],
  },
  {
    label: "Marketplace",
    icon: MarketplaceIcon,
    items: [
      { tab: "stores", label: "Stores", icon: StoreIcon, roles: ADMIN_ONLY },
      {
        tab: "store-status-logs",
        label: "Status Logs",
        icon: ClipboardListIcon,
        roles: ADMIN_ONLY,
      },
      { tab: "users", label: "Users", icon: UsersIcon, roles: ADMIN_ONLY },
      {
        tab: "orders",
        label: "Orders",
        icon: ShoppingCartIcon,
        roles: ADMIN_ONLY,
      },
    ],
  },
  {
    label: "Insights & Config",
    icon: BarChart2Icon,
    items: [
      {
        tab: "analytics",
        label: "Analytics",
        icon: BarChart2Icon,
        roles: ADMIN_ONLY,
      },
      {
        tab: "home-page",
        label: "Home Page",
        icon: HouseIcon,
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
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-sm text-muted-foreground">Theme</span>
              <ThemeToggle />
            </div>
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
