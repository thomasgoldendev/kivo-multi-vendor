import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { SearchIcon, ShoppingCartIcon } from "lucide-react";
import { categoryApi, type CategoryWithSubs } from "@/api/category.api";

export default function Navbar() {
  const [categories, setCategories] = useState<CategoryWithSubs[]>([]);
  const [hoveredCat, setHoveredCat] = useState<number | null>(null);

  useEffect(() => {
    categoryApi
      .getNamesAndSubcategories()
      .then(setCategories)
      .catch(console.error);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-6">
        {/* Logo */}
        <Link to="/" className="text-base font-bold shrink-0">
          Cheebo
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
              <a
                href="#"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {cat.name}
              </a>

              {hoveredCat === cat.id && cat.subcategories.length > 0 && (
                <div className="absolute left-0 top-full pt-2 z-50">
                  <div className="min-w-40 rounded-lg border bg-background shadow-lg py-1">
                    {cat.subcategories.map((sub) => (
                      <a
                        key={sub.id}
                        href="#"
                        className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      >
                        {sub.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm text-muted-foreground bg-muted/40 w-44">
            <SearchIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Search curated goods…</span>
          </div>

          <Button variant="ghost" size="icon" className="relative">
            <ShoppingCartIcon className="h-5 w-5" />
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              3
            </span>
          </Button>

          <Avatar className="h-8 w-8 cursor-pointer">
            <AvatarImage src="" />
            <AvatarFallback className="text-xs">U</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
