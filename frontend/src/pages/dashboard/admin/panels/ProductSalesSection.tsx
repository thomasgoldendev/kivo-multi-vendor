import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Search, PackageOpen } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { productApi, type ProductSummary } from "@/api/product.api";
import { useSaleProducts } from "@/hooks/useAdminDashboard";
import { getApiError } from "@/lib/api-error";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TablePagination } from "@/components/ui/table-pagination";
import { placeholderProduct } from "@/constants/placeholders";

const PAGE_SIZE = 8;

/** An ISO timestamp formatted for a <input type="datetime-local"> value. */
function toLocalInput(iso: string | null): string {
  return iso ? new Date(iso).toISOString().slice(0, 16) : "";
}

/** A product's OWN sale is active (mirrors the server rule). */
function isOwnSaleActive(p: ProductSummary): boolean {
  return (
    p.saleEnabled &&
    p.saleDiscountPercent > 0 &&
    (!p.saleEndsAt || new Date(p.saleEndsAt) > new Date())
  );
}

export default function ProductSalesSection({ storeId }: { storeId: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, isLoading } = useSaleProducts(storeId, page, search, PAGE_SIZE);
  const products = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const onSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  return (
    <section className="space-y-4" aria-labelledby="product-sales-heading">
      <div>
        <h3 id="product-sales-heading" className="text-lg font-semibold">
          Product sales
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Put individual products on sale. Customers always pay the better of the
          product and store-wide discount.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          placeholder="Search products in this store…"
          defaultValue={search}
          onChange={(e) => onSearch(e.target.value)}
          className="pl-9 h-9"
          aria-label="Search products in this store"
        />
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : products.length === 0 ? (
        <EmptyState searching={search.length > 0} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-55">Product</TableHead>
                  <TableHead className="w-22">On sale</TableHead>
                  <TableHead className="w-30">Discount</TableHead>
                  <TableHead className="w-52.5">Ends (optional)</TableHead>
                  <TableHead className="w-23 text-right">Save</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <ProductSaleRow key={p.id} product={p} storeId={storeId} />
                ))}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <TablePagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </section>
  );
}

function ProductSaleRow({
  product,
  storeId,
}: {
  product: ProductSummary;
  storeId: number;
}) {
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(product.saleEnabled);
  const [discount, setDiscount] = useState(product.saleDiscountPercent || 10);
  const [endsAt, setEndsAt] = useState(toLocalInput(product.saleEndsAt));
  const [saving, setSaving] = useState(false);

  const savedEndsAt = toLocalInput(product.saleEndsAt);
  const dirty =
    enabled !== product.saleEnabled ||
    (enabled &&
      (discount !== product.saleDiscountPercent || endsAt !== savedEndsAt));
  const invalid = enabled && (discount < 1 || discount > 90);

  const ownActive = isOwnSaleActive(product);
  const effectiveDiscount =
    product.salePrice != null && product.displayPrice > 0
      ? Math.round((1 - product.salePrice / product.displayPrice) * 100)
      : 0;

  const save = async () => {
    setSaving(true);
    try {
      await productApi.setSale(product.id, {
        saleEnabled: enabled,
        // The API requires 1–90 even when disabling; the value is ignored
        // server-side while the sale is off.
        saleDiscountPercent: Math.min(90, Math.max(1, discount)),
        saleEndsAt: enabled && endsAt ? new Date(endsAt).toISOString() : null,
      });
      toast.success(
        enabled
          ? `${product.name} is now ${discount}% off`
          : `Sale cleared on ${product.name}`,
      );
      await queryClient.invalidateQueries({
        queryKey: ["seller", "sale-products", storeId],
      });
    } catch (e) {
      toast.error(getApiError(e) ?? "Couldn't save the product sale.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <img
            src={product.thumbnail?.url ?? placeholderProduct}
            alt=""
            className="size-10 shrink-0 rounded-lg border object-cover"
          />
          <div className="min-w-0">
            <p className="truncate font-medium">{product.name}</p>
            <div className="flex items-center gap-1.5 text-sm">
              {product.salePrice != null ? (
                <>
                  <span className="font-medium text-foreground">
                    {product.salePrice.toFixed(2)} TND
                  </span>
                  <span className="text-xs text-muted-foreground line-through">
                    {product.displayPrice.toFixed(2)}
                  </span>
                  {effectiveDiscount > 0 && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">
                      −{effectiveDiscount}%
                    </span>
                  )}
                  {!ownActive && (
                    <span className="text-xs text-muted-foreground">
                      via store sale
                    </span>
                  )}
                </>
              ) : (
                <span className="text-muted-foreground">
                  {product.displayPrice.toFixed(2)} TND
                </span>
              )}
            </div>
          </div>
        </div>
      </TableCell>

      <TableCell>
        <Switch
          checked={enabled}
          onCheckedChange={setEnabled}
          aria-label={`Sale for ${product.name}`}
        />
      </TableCell>

      <TableCell>
        <div className="flex items-center gap-1.5">
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={90}
            value={discount}
            disabled={!enabled}
            onChange={(e) => setDiscount(Number(e.target.value))}
            aria-label={`Discount percent for ${product.name}`}
            aria-invalid={invalid}
            className="h-9 w-16"
          />
          <span
            className={
              enabled ? "text-sm text-muted-foreground" : "text-sm text-muted-foreground/50"
            }
          >
            % off
          </span>
        </div>
      </TableCell>

      <TableCell>
        <Input
          type="datetime-local"
          value={endsAt}
          disabled={!enabled}
          onChange={(e) => setEndsAt(e.target.value)}
          aria-label={`Sale end date for ${product.name}`}
          className="h-9"
        />
      </TableCell>

      <TableCell className="text-right">
        <Button
          size="sm"
          variant={dirty && !invalid ? "default" : "outline"}
          disabled={!dirty || invalid || saving}
          onClick={save}
          aria-label={saving ? "Saving" : undefined}
          className="min-w-17"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            "Save"
          )}
        </Button>
      </TableCell>
    </TableRow>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-2 rounded-xl border p-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-2">
          <Skeleton className="size-10 rounded-lg" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-6 w-10" />
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-44" />
          <Skeleton className="h-9 w-16" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ searching }: { searching: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
      <PackageOpen className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">
        {searching ? "No products match your search" : "No products in this store yet"}
      </p>
      <p className="max-w-xs text-sm text-muted-foreground">
        {searching
          ? "Try a different name, or clear the search to see every product."
          : "Add products to this store, then come back to put any of them on sale."}
      </p>
    </div>
  );
}
