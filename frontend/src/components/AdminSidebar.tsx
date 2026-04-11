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
import { signOut } from "@/lib/auth-client";
import { useNavigate } from "react-router-dom";

const NAV_GROUPS: {
  label: string;
  icon: React.ElementType;
  items: { tab: AdminTab; label: string; icon: React.ElementType }[];
}[] = [
  {
    label: "Catalog",
    icon: PackageIcon,
    items: [
      { tab: "categories", label: "Categories", icon: LayoutDashboardIcon },
      { tab: "subcategories", label: "Subcategories", icon: TagIcon },
      { tab: "products", label: "Products", icon: ShoppingBagIcon },
      { tab: "product-tags", label: "Product Tags", icon: TagsIcon },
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
    items: [{ tab: "users", label: "Users", icon: UsersIcon }],
  },
  {
    label: "Commerce",
    icon: ShoppingCartIcon,
    items: [{ tab: "orders", label: "Orders", icon: ShoppingCartIcon }],
  },
  {
    label: "Content",
    icon: LayoutIcon,
    items: [{ tab: "home-page", label: "Home Page", icon: LayoutIcon }],
  },
];

export default function AdminSidebar() {
  const activeTab = useAdminStore((s) => s.activeTab);
  const setActiveTab = useAdminStore((s) => s.setActiveTab);
  const user = useAuthStore((s) => s.user);
  const clearUser = useAuthStore((s) => s.clearUser);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    clearUser();
    navigate("/");
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <h1 className="text-lg font-bold">Cheebo Admin</h1>
        {user && (
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        )}
      </SidebarHeader>
      <SidebarContent>
        {NAV_GROUPS.map(({ label, items }) => (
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
