import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboardIcon,
  LogOutIcon,
  ShoppingCartIcon,
} from "lucide-react";
import { useCategoryStore } from "@/stores/category.store";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { signOut } from "@/lib/auth-client";
import SearchBar from "@/components/SearchBar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { placeholderUser } from "@/constants/placeholders";
import { usePlatformSettings } from "@/hooks/usePlatformLogo";

export default function Navbar() {
  const categories = useCategoryStore((s) => s.categories);
  const loadCategories = useCategoryStore((s) => s.load);
  const [hoveredCat, setHoveredCat] = useState<number | null>(null);
  const { user, isAuthenticated, clearUser } = useAuthStore();
  const cartCount = useCartStore((s) =>
    s.items.reduce((n, i) => n + i.quantity, 0),
  );
  const navigate = useNavigate();
  const { logoUrl, platformName } = usePlatformSettings();

  const handleSignOut = async () => {
    await signOut();
    clearUser();
    navigate("/");
  };

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="flex h-14 w-full items-center justify-between px-6">
        {/* Left: Logo + Categories */}
        <div className="flex items-center gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Platform logo"
                className="h-7 w-auto object-contain"
              />
            ) : null}
            <span className="text-base font-bold">{platformName}</span>
          </Link>

          {/* Category nav */}
          <nav className="hidden md:flex items-center gap-5 text-sm">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="relative"
                onMouseEnter={() => setHoveredCat(cat.id)}
                onMouseLeave={() => setHoveredCat(null)}
              >
                <Link
                  to={`/products?categoryId=${cat.id}`}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {cat.name}
                </Link>

                {hoveredCat === cat.id && cat.subcategories.length > 0 && (
                  <div className="absolute left-0 top-full pt-2 z-50">
                    <div className="min-w-40 rounded-lg border bg-background shadow-lg py-1">
                      {cat.subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/products?categoryId=${cat.id}&subcategoryId=${sub.id}`}
                          className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>
        {/* end left group */}

        {/* Right side */}
        <div className="ml-auto flex items-center gap-3">
          <SearchBar />

          <Link
            to="/cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent transition-colors"
          >
            <ShoppingCartIcon className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {cartCount}
              </span>
            )}
          </Link>

          <ThemeToggle />

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarImage src={user.image ?? placeholderUser} />
                <AvatarFallback>
                  <img
                    src={placeholderUser}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:flex flex-col leading-tight">
                <span className="text-sm font-medium">{user.name}</span>
                <span className="text-xs text-muted-foreground">
                  ({user.email})
                </span>
              </div>
              {(user.role === "ADMIN" || user.role === "SELLER") && (
                <Button variant="outline" size="sm" asChild>
                  <Link to="/dashboard">
                    <LayoutDashboardIcon className="h-3.5 w-3.5 mr-1" />
                    Dashboard
                  </Link>
                </Button>
              )}
              {user.role === "CUSTOMER" && (
                <>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/my-account">My Account</Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link to="/become-a-seller/rules">Become a Seller</Link>
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                title="Sign out"
              >
                <LogOutIcon className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Log In</Link>
              </Button>
              <Button size="sm" asChild>
                <Link to="/register">Sign Up</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
