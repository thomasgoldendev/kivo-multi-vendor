import {
  type SortOption,
  type StoreCategory,
  type StoreCard,
} from "@/api/product.api";
import type { StorePageData } from "@/api/store.api";
import type { PaginatedResult } from "@/types";
import ProductCard from "@/components/ProductCard";
import { placeholderStore } from "@/constants/placeholders";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import StoreFilterSidebar from "@/components/StoreFilterSidebar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { Link } from "react-router-dom";
import { ChevronRight, SlidersHorizontal } from "lucide-react";
import { useCustomization } from "@/components/storefront/customizationContext";
import {
  BANNER_HEIGHT_CLASS,
  FONT_STACK,
  GRID_COLS_CLASS,
  LOGO_SIZE_PX,
  SIDEBAR_WIDTH_CLASS,
} from "@/lib/customization/types";
import type {
  BannerConfig,
  BannerSection,
  FeaturedProductsSection,
  HeroSection,
  ProductGridConfig,
  ProductGridSection,
  RichTextSection,
} from "@/lib/customization/types";
import RichTextBlock from "@/components/storefront/RichTextBlock";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

interface TemplateProps {
  store: StorePageData | undefined;
  categories: StoreCategory[];
  products: StoreCard[];
  /** Live cards for the hand-picked Featured products section (by id). */
  featuredProducts?: StoreCard[];
  result: PaginatedResult<StoreCard> | undefined;
  loading: boolean;
  page: number;
  sort: SortOption;
  selectedSubcategory: number[];
  onPageChange: (page: number) => void;
  onSortChange: (sort: SortOption) => void;
  onSubcategoryChange: (subId: number | null) => void;
  onClearFilters: () => void;
  priceBounds?: { min: number; max: number };
  priceRange?: [number, number];
  onPriceRangeChange?: (range: [number, number]) => void;
}

export default function UniversalTemplate({
  store,
  categories,
  products,
  featuredProducts = [],
  result,
  loading,
  page,
  sort,
  selectedSubcategory,
  onPageChange,
  onSortChange,
  onSubcategoryChange,
  onClearFilters,
  priceBounds,
  priceRange,
  onPriceRangeChange,
}: TemplateProps) {
  const customization = useCustomization();
  const { announcementBar, header, sidebar, footer } = customization;

  // v2 stores the body as an ordered `sections` array; reconstruct the banner
  // and product-grid locals (with `enabled` merged back in) so the layout below
  // is unchanged.
  const bannerSection = customization.sections.find(
    (s): s is BannerSection => s.type === "banner",
  );
  const gridSection = customization.sections.find(
    (s): s is ProductGridSection => s.type === "productGrid",
  );
  const banner = {
    ...bannerSection?.config,
    enabled: bannerSection?.enabled ?? false,
  } as BannerConfig & { enabled: boolean };
  const productGrid = (gridSection?.config ?? {}) as ProductGridConfig;

  const heroSection = customization.sections.find(
    (s): s is HeroSection => s.type === "hero",
  );
  const hero = heroSection?.config;

  const featuredSection = customization.sections.find(
    (s): s is FeaturedProductsSection => s.type === "featuredProducts",
  );
  const featured = featuredSection?.config;
  // Resolve the picked ids to live cards, preserving the seller's chosen order
  // and silently dropping any product that no longer exists.
  const featuredCards = featured
    ? featured.productIds
        .map((id) => featuredProducts.find((p) => p.id === id))
        .filter((p): p is StoreCard => p != null)
    : [];

  const featuredContainerClass =
    featured?.layout === "carousel"
      ? "flex gap-5 overflow-x-auto pb-2"
      : featured?.layout === "spotlight"
        ? "grid gap-6 grid-cols-1 sm:grid-cols-2"
        : "grid gap-5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  const featuredCardClass =
    featured?.cardStyle === "elevated"
      ? "group flex flex-col rounded-[var(--store-radius)] bg-card overflow-hidden shadow-md hover:shadow-lg transition-shadow"
      : featured?.cardStyle === "outline"
        ? "group flex flex-col rounded-[var(--store-radius)] border-2 bg-card overflow-hidden hover:border-[var(--store-primary)] transition-colors"
        : "group flex flex-col bg-card overflow-hidden hover:opacity-90 transition";

  // Repeatable Rich text blocks render either above or below the product grid,
  // determined by each block's position relative to the grid in the sections
  // array (so a seller can reorder them into place).
  const gridIndex = customization.sections.findIndex(
    (s) => s.type === "productGrid",
  );
  const richTextAbove = customization.sections.filter(
    (s, i): s is RichTextSection =>
      s.type === "richText" &&
      s.enabled &&
      (gridIndex === -1 || i < gridIndex),
  );
  const richTextBelow = customization.sections.filter(
    (s, i): s is RichTextSection =>
      s.type === "richText" && s.enabled && gridIndex !== -1 && i > gridIndex,
  );

  const bannerImg =
    banner.imageUrl ?? store?.thumbnailUrl ?? store?.logoUrl ?? placeholderStore;
  const logoUrl = store?.logoUrl ?? placeholderStore;

  const overlayClass =
    banner.overlay === "dark"
      ? "bg-black/40"
      : banner.overlay === "light"
        ? "bg-white/40"
        : "";

  const cardClass =
    productGrid.cardStyle === "flat"
      ? "group flex flex-col bg-card overflow-hidden hover:opacity-90 transition"
      : productGrid.cardStyle === "border"
        ? "group flex flex-col rounded-[var(--store-radius)] border bg-card overflow-hidden hover:border-[var(--store-primary)] transition-colors"
        : "group flex flex-col rounded-[var(--store-radius)] bg-card overflow-hidden shadow-md hover:shadow-lg transition-shadow";

  // Active-filter count powers the mobile "Filters" drawer badge.
  const priceFiltered = Boolean(
    priceBounds &&
      priceRange &&
      (priceRange[0] > priceBounds.min || priceRange[1] < priceBounds.max),
  );
  const activeFilterCount = selectedSubcategory.length + (priceFiltered ? 1 : 0);
  const hasFilter = activeFilterCount > 0;

  return (
    <>
      {/* Announcement Bar */}
      {announcementBar.enabled && announcementBar.text && (
        announcementBar.link ? (
          <a
            href={announcementBar.link}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full py-2 px-4 text-center text-sm font-medium transition-opacity hover:opacity-90"
            style={{ background: announcementBar.background, color: announcementBar.textColor }}
          >
            {announcementBar.text}
          </a>
        ) : (
          <div
            className="w-full py-2 px-4 text-center text-sm font-medium"
            style={{ background: announcementBar.background, color: announcementBar.textColor }}
          >
            {announcementBar.text}
          </div>
        )
      )}
      {/* Banner */}
      {banner.enabled && (
        <div
          className={`relative w-full overflow-hidden bg-muted ${BANNER_HEIGHT_CLASS[banner.height]}`}
        >
          <img
            src={bannerImg}
            alt={store?.name ?? "Store banner"}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = placeholderStore;
            }}
          />
          {overlayClass && (
            <div className={`absolute inset-0 ${overlayClass}`} />
          )}
          {banner.heading && (
            <div
              className={`absolute inset-0 flex items-center px-8 ${
                banner.align === "left"
                  ? "justify-start"
                  : banner.align === "right"
                    ? "justify-end"
                    : "justify-center"
              }`}
            >
              <h2
                className="text-3xl font-bold drop-shadow-md"
                style={{
                  fontFamily: FONT_STACK[banner.headingFont],
                  color: banner.headingColor,
                }}
              >
                {banner.heading}
              </h2>
            </div>
          )}
        </div>
      )}

      {/* Hero */}
      {heroSection?.enabled && hero && (
        <section
          className={`relative w-full overflow-hidden ${
            hero.layout === "full-bleed" ? "" : "mx-auto max-w-6xl"
          }`}
        >
          {hero.imageUrl && (
            <img
              src={hero.imageUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {hero.overlay !== "none" && (
            <div
              className={`absolute inset-0 ${
                hero.overlay === "dark"
                  ? "bg-black/50"
                  : hero.overlay === "light"
                    ? "bg-white/50"
                    : "bg-linear-to-t from-black/60 to-transparent"
              }`}
            />
          )}
          <div
            className={`relative flex flex-col gap-4 px-8 py-16 ${
              hero.layout === "split"
                ? "items-start text-left"
                : "items-center text-center"
            }`}
          >
            <h1
              className="text-4xl font-bold"
              style={{
                fontFamily: FONT_STACK[hero.headingFont],
                color: hero.headingColor,
              }}
            >
              {hero.heading}
            </h1>
            {hero.subheading && (
              <p
                className="max-w-2xl text-base opacity-90"
                style={{ color: hero.headingColor }}
              >
                {hero.subheading}
              </p>
            )}
            {hero.ctaLabel && (
              <a
                href={hero.ctaHref || "#"}
                className="rounded-[var(--store-radius)] bg-[var(--store-primary)] px-6 py-2.5 text-sm font-semibold text-white"
              >
                {hero.ctaLabel}
              </a>
            )}
          </div>
        </section>
      )}

      {/* Featured products */}
      {featuredSection?.enabled && featured && featuredCards.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-10">
          {featured.heading && (
            <h2
              className="mb-6 text-2xl font-bold"
              style={{ fontFamily: "var(--store-font-heading)" }}
            >
              {featured.heading}
            </h2>
          )}
          <div className={featuredContainerClass}>
            {featuredCards.map((p) => (
              <div
                key={p.id}
                className={`relative ${
                  featured.layout === "carousel"
                    ? "w-56 shrink-0"
                    : ""
                }`}
              >
                {featured.accentBadge && (
                  <span className="absolute left-2 top-2 z-10 rounded-full bg-[var(--store-primary)] px-2 py-0.5 text-[11px] font-semibold text-white">
                    {featured.badgeLabel}
                  </span>
                )}
                <ProductCard product={p} className={featuredCardClass} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Breadcrumbs */}
      {header.showBreadcrumbs && store && (
        <nav
          aria-label="Breadcrumb"
          className="mx-auto max-w-6xl px-6 pt-3 pb-0"
        >
          <ol className="flex items-center gap-1 text-xs text-muted-foreground">
            <li>
              <Link to="/" className="hover:text-foreground transition-colors">
                Home
              </Link>
            </li>
            <li><ChevronRight className="h-3 w-3" /></li>
            <li>
              <Link to="/stores" className="hover:text-foreground transition-colors">
                Stores
              </Link>
            </li>
            <li><ChevronRight className="h-3 w-3" /></li>
            <li
              className="font-medium truncate max-w-50"
              style={{ color: "var(--store-primary)" }}
              aria-current="page"
            >
              {store.name}
            </li>
          </ol>
        </nav>
      )}

      {/* Store identity */}
      <div
        className={header.sticky ? "sticky top-0 z-10" : ""}
        style={{
          background:
            header.background === "transparent"
              ? undefined
              : header.background,
        }}
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-end gap-5 pt-5 pb-6">
            {header.showLogo && (
              <div
                className={`shrink-0 overflow-hidden border-4 border-background shadow-md bg-muted ${LOGO_SIZE_PX[header.logoSize]} ${banner.enabled ? "-mt-10" : ""}`}
                style={{ borderRadius: "var(--store-radius)" }}
              >
                <img
                  src={logoUrl}
                  alt={store?.name ?? "Store logo"}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = placeholderStore;
                  }}
                />
              </div>
            )}
            <div className="pb-1">
              {store ? (
                <>
                  <h1
                    className="text-2xl font-bold"
                    style={{ fontFamily: "var(--store-font-heading)" }}
                  >
                    {store.name}
                  </h1>
                  {store.description && (
                    <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                      {store.description}
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  <div className="h-6 w-48 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-80 animate-pulse rounded bg-muted" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t" />

      {/* Rich text — blocks positioned above the product grid */}
      {richTextAbove.length > 0 && (
        <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
          {richTextAbove.map((b) => (
            <RichTextBlock key={b.id} config={b.config} />
          ))}
        </div>
      )}

      {/* Main content: sidebar + products. Stacks on mobile; the filter
          sidebar is desktop-only and moves into a drawer below the lg break. */}
      <div className="flex flex-col lg:flex-row">
        {sidebar.enabled && (
          <div
            className={`hidden shrink-0 lg:block ${SIDEBAR_WIDTH_CLASS[sidebar.width]}`}
            style={{
              background: sidebar.background,
              color: sidebar.textColor,
            }}
          >
            <StoreFilterSidebar
              categories={categories}
              selectedSubcategory={selectedSubcategory}
              onSubcategoryChange={onSubcategoryChange}
              onClearFilters={onClearFilters}
              filterMode={sidebar.filterMode}
              innerBackground={sidebar.innerBackground}
              showCategoryCounts={sidebar.showCategoryCounts}
              showPriceRange={sidebar.showPriceRange}
              priceBounds={priceBounds}
              priceRange={priceRange}
              onPriceRangeChange={onPriceRangeChange}
            />
          </div>
        )}

        {/* Products section */}
        <div
          className="flex-1 min-w-0 px-6 py-8"
          style={
            productGrid.background === "transparent"
              ? undefined
              : { background: productGrid.background }
          }
        >
          {/* Toolbar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {sidebar.enabled && (
                <Sheet>
                  <SheetTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="lg:hidden"
                    >
                      <SlidersHorizontal
                        className="mr-2 h-4 w-4"
                        aria-hidden="true"
                      />
                      Filters
                      {hasFilter && (
                        <Badge variant="secondary" className="ml-2">
                          {activeFilterCount}
                        </Badge>
                      )}
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 max-w-[85vw]">
                    <SheetHeader>
                      <SheetTitle>Filters</SheetTitle>
                    </SheetHeader>
                    <div className="overflow-y-auto px-4 pb-6">
                      <StoreFilterSidebar
                        embedded
                        categories={categories}
                        selectedSubcategory={selectedSubcategory}
                        onSubcategoryChange={onSubcategoryChange}
                        onClearFilters={onClearFilters}
                        filterMode={sidebar.filterMode}
                        showCategoryCounts={sidebar.showCategoryCounts}
                        showPriceRange={sidebar.showPriceRange}
                        priceBounds={priceBounds}
                        priceRange={priceRange}
                        onPriceRangeChange={onPriceRangeChange}
                      />
                    </div>
                  </SheetContent>
                </Sheet>
              )}
              <p
                className="text-sm text-muted-foreground"
                aria-live="polite"
              >
                {result
                  ? `Showing ${Math.min((page - 1) * 20 + 1, result.meta.total)}–${Math.min(page * 20, result.meta.total)} of ${result.meta.total} products`
                  : "Loading…"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-muted-foreground sm:inline">
                Sort by:
              </span>
              <Select
                value={sort}
                onValueChange={(v) => onSortChange(v as SortOption)}
              >
                <SelectTrigger className="w-40 sm:w-44" aria-label="Sort products">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div className={`grid gap-5 ${GRID_COLS_CLASS[productGrid.columns]}`}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-square animate-pulse rounded-xl bg-muted" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-24 text-center text-muted-foreground">
              No products found
              {selectedSubcategory.length > 0 ? " for this filter" : ""}.
            </div>
          ) : (
            <div className={`grid gap-5 ${GRID_COLS_CLASS[productGrid.columns]}`}>
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  className={cardClass}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {result && result.meta.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
              >
                ‹
              </Button>
              {Array.from(
                { length: result.meta.totalPages },
                (_, i) => i + 1,
              )
                .filter(
                  (p) =>
                    p === 1 ||
                    p === result.meta.totalPages ||
                    Math.abs(p - page) <= 1,
                )
                .reduce<(number | "…")[]>((acc, p, i, arr) => {
                  if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("…");
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) =>
                  p === "…" ? (
                    <span
                      key={`ellipsis-${i}`}
                      className="px-1 text-sm text-muted-foreground"
                    >
                      …
                    </span>
                  ) : (
                    <Button
                      key={p}
                      variant={p === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => onPageChange(p as number)}
                      style={
                        p === page
                          ? {
                              background: "var(--store-primary)",
                              borderColor: "var(--store-primary)",
                            }
                          : undefined
                      }
                    >
                      {p}
                    </Button>
                  ),
                )}
              <Button
                variant="outline"
                size="sm"
                disabled={page === result.meta.totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                ›
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Rich text — blocks positioned below the product grid */}
      {richTextBelow.length > 0 && (
        <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
          {richTextBelow.map((b) => (
            <RichTextBlock key={b.id} config={b.config} />
          ))}
        </div>
      )}

      {/* Footer */}
      {footer.enabled && (
        <footer
          className="mt-12 border-t px-6 py-8"
          style={
            footer.background === "transparent"
              ? undefined
              : { background: footer.background }
          }
        >
          <div className="mx-auto max-w-6xl text-sm text-muted-foreground">
            {/* M2 renders plain text; M4 will pipe contentMd through DOMPurify + a markdown renderer. */}
            {footer.contentMd ? (
              <div className="prose prose-sm max-w-none prose-a:text-(--store-primary)">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeSanitize]}
                >
                  {footer.contentMd}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="italic opacity-60">Footer text appears here.</p>
            )}
            {footer.socialLinks.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-3">
                {footer.socialLinks.map((link) => (
                  <li key={`${link.platform}-${link.url}`}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-foreground"
                      style={{ color: "var(--store-primary)" }}
                    >
                      {link.platform}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </footer>
      )}
    </>
  );
}
