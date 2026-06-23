import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import {
  ChevronDownIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  ShoppingCartIcon,
  StoreIcon,
  PackageIcon,
} from "lucide-react";

// How many categories sit inline in the desktop bar before the rest collapse
// into a "More" dropdown (keeps the bar from overflowing as categories grow).
const INLINE_CATEGORIES = 4;
import { useCategoryStore } from "@/stores/category.store";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { signOut } from "@/lib/auth-client";
import SearchBar from "@/components/SearchBar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { placeholderUser } from "@/constants/placeholders";
import { usePlatformSettings } from "@/hooks/usePlatformLogo";

// Shared row style for the mobile drawer's tappable links (≥44px tall).
const DRAWER_ROW =
  "flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-foreground hover:bg-accent transition-colors";

export default function Navbar() {
  const categories = useCategoryStore((s) => s.categories);
  const loadCategories = useCategoryStore((s) => s.load);
  const [hoveredCat, setHoveredCat] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, clearUser } = useAuthStore();
  const cartCount = useCartStore((s) =>
    s.items.reduce((n, i) => n + i.quantity, 0),
  );
  const navigate = useNavigate();
  const { logoUrl, platformName } = usePlatformSettings();

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    clearUser();
    navigate("/");
  };

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="flex h-14 w-full items-center justify-between gap-2 px-4 sm:px-6">
        {/* Left: menu (mobile) + Logo + Categories */}
        <div className="flex min-w-0 items-center gap-2 xl:gap-6">
          {/* Hamburger — mobile only, on the left */}
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 shrink-0 xl:hidden"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <MenuIcon className="h-5 w-5" />
          </Button>

          {/* Logo — keeps its full width on desktop; truncates only if a long
              platform name would otherwise crowd the mobile actions */}
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 xl:min-w-fit"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Platform logo"
                className="h-7 w-auto shrink-0 object-contain"
              />
            ) : null}
            <span className="truncate text-base font-bold">{platformName}</span>
          </Link>

          {/* Category nav (desktop) — first few inline, the rest under "More" */}
          <nav className="hidden xl:flex items-center gap-5 text-sm">
            {categories.slice(0, INLINE_CATEGORIES).map((cat) => (
              <div
                key={cat.id}
                className="relative"
                onMouseEnter={() => setHoveredCat(cat.id)}
                onMouseLeave={() => setHoveredCat(null)}
              >
                <Link
                  to={`/products?categoryId=${cat.id}`}
                  className="whitespace-nowrap text-muted-foreground hover:text-foreground transition-colors"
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

            {categories.length > INLINE_CATEGORIES && (
              <div
                className="relative"
                onMouseEnter={() => setHoveredCat(-1)}
                onMouseLeave={() => setHoveredCat(null)}
              >
                <button
                  type="button"
                  className="flex items-center gap-1 whitespace-nowrap text-muted-foreground hover:text-foreground transition-colors"
                >
                  More
                  <ChevronDownIcon className="h-3.5 w-3.5" />
                </button>

                {hoveredCat === -1 && (
                  <div className="absolute left-0 top-full pt-2 z-50">
                    <div className="grid max-h-[70vh] w-56 grid-cols-1 gap-0.5 overflow-y-auto rounded-lg border bg-background p-1.5 shadow-lg">
                      {categories.slice(INLINE_CATEGORIES).map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/products?categoryId=${cat.id}`}
                          className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>
        {/* end left group */}

        {/* Right: actions (kept lean on mobile) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SearchBar />

          <Link
            to="/cart"
            aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent transition-colors"
          >
            <ShoppingCartIcon className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          {/* Desktop actions */}
          <div className="hidden xl:flex items-center gap-2">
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
                <div className="hidden 2xl:flex flex-col leading-tight">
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

          {/* Mobile menu drawer (opened by the hamburger on the left) */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetContent
              side="left"
              className="flex w-[88vw] max-w-sm flex-col gap-0 p-0"
            >
              <SheetHeader className="border-b p-4 pr-12">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                {isAuthenticated && user ? (
                  <div className="flex items-center gap-3">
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
                    <div className="min-w-0 text-left">
                      <p className="truncate text-sm font-semibold">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-left">
                    <p className="text-sm font-semibold">
                      Welcome to {platformName}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <SheetClose asChild>
                        <Button variant="outline" asChild>
                          <Link to="/login">Log In</Link>
                        </Button>
                      </SheetClose>
                      <SheetClose asChild>
                        <Button asChild>
                          <Link to="/register">Sign Up</Link>
                        </Button>
                      </SheetClose>
                    </div>
                  </div>
                )}
              </SheetHeader>

              <div className="flex-1 overflow-y-auto p-2">
                <nav className="flex flex-col">
                  <SheetClose asChild>
                    <Link to="/products" className={DRAWER_ROW}>
                      <PackageIcon className="h-4 w-4 text-muted-foreground" />
                      All products
                    </Link>
                  </SheetClose>
                  <SheetClose asChild>
                    <Link to="/stores" className={DRAWER_ROW}>
                      <StoreIcon className="h-4 w-4 text-muted-foreground" />
                      All stores
                    </Link>
                  </SheetClose>
                </nav>

                {categories.length > 0 && (
                  <>
                    <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Categories
                    </p>
                    <Accordion type="multiple">
                      {categories.map((cat) =>
                        cat.subcategories.length > 0 ? (
                          <AccordionItem
                            key={cat.id}
                            value={String(cat.id)}
                            className="border-b-0"
                          >
                            <AccordionTrigger className="rounded-md px-3 py-3 text-sm font-medium hover:bg-accent hover:no-underline">
                              {cat.name}
                            </AccordionTrigger>
                            <AccordionContent className="pb-1">
                              <SheetClose asChild>
                                <Link
                                  to={`/products?categoryId=${cat.id}`}
                                  className="block rounded-md py-2 pl-10 pr-3 text-sm font-medium text-foreground hover:bg-accent"
                                >
                                  All {cat.name}
                                </Link>
                              </SheetClose>
                              {cat.subcategories.map((sub) => (
                                <SheetClose asChild key={sub.id}>
                                  <Link
                                    to={`/products?categoryId=${cat.id}&subcategoryId=${sub.id}`}
                                    className="block rounded-md py-2 pl-10 pr-3 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                                  >
                                    {sub.name}
                                  </Link>
                                </SheetClose>
                              ))}
                            </AccordionContent>
                          </AccordionItem>
                        ) : (
                          <SheetClose asChild key={cat.id}>
                            <Link
                              to={`/products?categoryId=${cat.id}`}
                              className={DRAWER_ROW}
                            >
                              {cat.name}
                            </Link>
                          </SheetClose>
                        ),
                      )}
                    </Accordion>
                  </>
                )}

                {isAuthenticated && user && (
                  <>
                    <Separator className="my-2" />
                    {(user.role === "ADMIN" || user.role === "SELLER") && (
                      <SheetClose asChild>
                        <Link to="/dashboard" className={DRAWER_ROW}>
                          <LayoutDashboardIcon className="h-4 w-4 text-muted-foreground" />
                          Dashboard
                        </Link>
                      </SheetClose>
                    )}
                    {user.role === "CUSTOMER" && (
                      <>
                        <SheetClose asChild>
                          <Link to="/my-account" className={DRAWER_ROW}>
                            My Account
                          </Link>
                        </SheetClose>
                        <SheetClose asChild>
                          <Link
                            to="/become-a-seller/rules"
                            className={DRAWER_ROW}
                          >
                            Become a Seller
                          </Link>
                        </SheetClose>
                      </>
                    )}
                  </>
                )}
              </div>

              <SheetFooter className="gap-3 border-t p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Theme</span>
                  <ThemeToggle />
                </div>
                {isAuthenticated && user && (
                  <Button variant="outline" onClick={handleSignOut}>
                    <LogOutIcon className="mr-2 h-4 w-4" />
                    Sign out
                  </Button>
                )}
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
