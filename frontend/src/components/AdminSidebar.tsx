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
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import { placeholderUser } from "@/constants/placeholders";

// Taller, roomier rows that echo the home hamburger drawer's tappable links:
// muted icon by default, accent-coloured when the tab is active.
const NAV_ROW =
  "h-10 gap-3 px-3 font-medium [&>svg]:text-muted-foreground data-[active=true]:[&>svg]:text-sidebar-accent-foreground";

// Section headings that match the drawer's "Categories" label.
const GROUP_LABEL =
  "px-3 text-[11px] font-semibold uppercase tracking-wide text-sidebar-foreground/60";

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
  const { isMobile, setOpenMobile } = useSidebar();

  // On mobile the sidebar is an off-canvas drawer; switching tabs doesn't change
  // the route, so close it after a selection to reveal the content underneath.
  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    if (isMobile) setOpenMobile(false);
  };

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

  const showPremiumBadge = role === "SELLER" && !premiumLoading && isPremiumActive;

  return (
    <Sidebar>
      <SidebarHeader className="gap-0 p-0">
        {/* Brand strip — where am I */}
        <div className="flex items-center gap-2 px-4 pt-4 pb-3">
          {logoUrl && (
            <img
              src={logoUrl}
              alt="Logo"
              className="h-6 w-auto shrink-0 object-contain"
            />
          )}
          <span className="truncate text-sm font-semibold tracking-tight">
            {platformName}
          </span>
          <Badge
            variant={role === "ADMIN" ? "default" : "secondary"}
            className="ml-auto"
          >
            {role === "ADMIN" ? "Admin" : "Seller"}
          </Badge>
        </div>

        {/* Profile block — mirrors the home drawer's header */}
        {user && (
          <div className="flex items-center gap-3 border-y bg-sidebar-accent/40 px-4 py-3">
            <Avatar className="h-10 w-10 shrink-0">
              <AvatarImage src={user.image ?? placeholderUser} />
              <AvatarFallback>
                <img
                  src={placeholderUser}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                {showPremiumBadge && (
                  <CrownIcon className="size-3.5 shrink-0 text-amber-500" />
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
        )}
      </SidebarHeader>

      <SidebarContent>
        {filteredGroups.map(({ label, items }) => (
          <SidebarGroup key={label}>
            <SidebarGroupLabel className={GROUP_LABEL}>
              {label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map(({ tab, label: itemLabel, icon: Icon }) => (
                  <SidebarMenuItem key={tab}>
                    <SidebarMenuButton
                      className={NAV_ROW}
                      isActive={activeTab === tab}
                      onClick={() => selectTab(tab)}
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
          <div className="mx-3 my-2 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950">
            <div className="mb-1 flex items-center gap-2">
              <CrownIcon className="size-4 text-amber-500" />
              <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                Go Premium
              </span>
            </div>
            <p className="mb-2 text-xs text-muted-foreground">
              Unlock all templates and remove product limits.
            </p>
            <Button
              size="sm"
              className="w-full bg-amber-500 text-white hover:bg-amber-600"
              onClick={() => navigate("/upgrade")}
            >
              Upgrade Now
            </Button>
          </div>
        )}
      </SidebarContent>

      {/* Footer — mirrors the home drawer's footer */}
      <SidebarFooter className="gap-1 border-t p-2">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-sm text-muted-foreground">Theme</span>
          <ThemeToggle />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className={NAV_ROW} onClick={() => navigate("/")}>
              <HouseIcon />
              <span>Home</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton className={NAV_ROW} onClick={handleSignOut}>
              <LogOutIcon />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
