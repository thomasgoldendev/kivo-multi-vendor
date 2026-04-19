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
import { ADMIN_ONLY, ADMIN_AND_SELLER } from "@/constants/enums";
import { signOut } from "@/lib/auth-client";
import { useNavigate } from "react-router-dom";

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
    label: "Content",
    icon: LayoutIcon,
    items: [
      {
        tab: "home-page",
        label: "Home Page",
        icon: LayoutIcon,
        roles: ADMIN_ONLY,
      },
    ],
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
        roles: ADMIN_AND_SELLER,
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
        <h1 className="text-lg font-bold">
          {role === "ADMIN" ? "Cheebo Admin" : "Cheebo Dashboard"}
        </h1>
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
