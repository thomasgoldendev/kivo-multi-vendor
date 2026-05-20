import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MapPinIcon } from "lucide-react";
import type { StoreSummary } from "@/api/store.api";
import { placeholderStore } from "@/constants/placeholders";

interface StoreCardProps {
  store: StoreSummary;
  /**
   * "compact" — smaller card used in home page carousels/grids (h-32 banner, h-11 avatar)
   * "full"    — larger card used in the Stores listing page (h-48 banner, h-14 avatar)
   */
  variant?: "compact" | "full";
}

function resolveUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return `/uploads/stores/${raw.replace(/^.*[\\/]/, "")}`;
}

export default function StoreCard({ store, variant = "full" }: StoreCardProps) {
  const logo = resolveUrl(store.logoUrl);
  const thumbnail = resolveUrl(store.thumbnailUrl);
  const bannerSrc = thumbnail ?? logo ?? placeholderStore;
  const logoSrc = logo ?? placeholderStore;

  if (variant === "compact") {
    return (
      <Link
        to={`/stores/${store.slug}`}
        className="rounded-xl border bg-card overflow-hidden hover:shadow-md transition-shadow block"
      >
        <div className="relative h-32 bg-muted">
          <img
            src={bannerSrc}
            alt={store.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute -bottom-5 left-4 z-10">
            <Avatar className="h-11 w-11 border-2 border-background shadow">
              <AvatarImage src={logoSrc} />
              <AvatarFallback>
                <img
                  src={placeholderStore}
                  alt={store.name}
                  className="h-full w-full object-cover"
                />
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
        <div className="px-4 pt-8 pb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm">{store.name}</span>
            {store._count !== undefined && (
              <Badge variant="secondary" className="text-[10px]">
                {store._count.products} ITEMS
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
            {store.description}
          </p>
          <span className="mt-3 block text-xs font-medium text-primary hover:underline underline-offset-4">
            Visit Boutique
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/stores/${store.slug}`}
      className="rounded-2xl border bg-card overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
    >
      <div className="relative h-48 bg-linear-to-br from-muted to-muted/50">
        <img
          src={bannerSrc}
          alt={store.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute -bottom-5 left-5 z-10">
          <Avatar className="h-14 w-14 border-4 border-card shadow-md">
            <AvatarImage src={logoSrc} />
            <AvatarFallback>
              <img
                src={placeholderStore}
                alt={store.name}
                className="h-full w-full object-cover"
              />
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
      <div className="flex-1 flex flex-col px-5 pt-8 pb-5">
        <h3 className="font-semibold text-base leading-tight">{store.name}</h3>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPinIcon className="h-3 w-3 shrink-0" />
          Independent Boutique
        </p>
        <p className="mt-2 text-sm text-muted-foreground line-clamp-2 flex-1">
          {store.description || "No description available."}
        </p>
        <span className="mt-4 w-full rounded-lg border py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors text-center block">
          Visit Store
        </span>
      </div>
    </Link>
  );
}
