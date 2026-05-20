import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import type { FilterMode } from "@/lib/customization/types";

interface Category {
  id: number;
  name: string;
  subcategories: { id: number; name: string }[];
}

interface StoreFilterSidebarProps {
  categories: Category[];
  selectedSubcategory: number | number[];
  onSubcategoryChange: (subId: number | null) => void;
  onClearFilters: () => void;
  /** "default" = minimal sticky sidebar; "card" = bordered card (Classic template) */
  variant?: "default" | "card";
  /** Visual style of the subcategory controls. Defaults to "checkbox". */
  filterMode?: FilterMode;
  /** Inner panel background. When omitted, the parent's bg shows through. */
  innerBackground?: string;
  className?: string;
}

/** Single subcategory row, styled per the active filterMode. */
function FilterControl({
  id,
  name,
  selected,
  onToggle,
  mode,
}: {
  id: number;
  name: string;
  selected: boolean;
  onToggle: () => void;
  mode: FilterMode;
}) {
  if (mode === "pills") {
    return (
      <button
        type="button"
        onClick={onToggle}
        className={`text-xs px-2.5 py-1 rounded-full border transition ${
          selected
            ? "bg-(--store-primary) text-white border-(--store-primary)"
            : "bg-background hover:bg-muted"
        }`}
      >
        {name}
      </button>
    );
  }

  if (mode === "radio") {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2 text-left w-full"
      >
        <span
          className={`h-4 w-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
            selected ? "border-(--store-primary)" : "border-muted-foreground"
          }`}
        >
          {selected && (
            <span className="h-2 w-2 rounded-full bg-(--store-primary)" />
          )}
        </span>
        <span className="text-sm select-none leading-none">{name}</span>
      </button>
    );
  }

  // checkbox (default)
  return (
    <>
      <Checkbox
        id={`sub-${id}`}
        checked={selected}
        onCheckedChange={onToggle}
      />
      <label
        htmlFor={`sub-${id}`}
        className="text-sm cursor-pointer select-none leading-none"
      >
        {name}
      </label>
    </>
  );
}

export default function StoreFilterSidebar({
  categories,
  selectedSubcategory,
  onSubcategoryChange,
  onClearFilters,
  variant = "default",
  filterMode = "checkbox",
  innerBackground,
  className,
}: StoreFilterSidebarProps) {
  const isSelected = (subId: number) =>
    Array.isArray(selectedSubcategory)
      ? selectedSubcategory.includes(subId)
      : selectedSubcategory === subId;
  const hasFilter = Array.isArray(selectedSubcategory)
    ? selectedSubcategory.length > 0
    : selectedSubcategory !== null;
  const inner =
    variant === "card" ? (
      <div className="sticky top-20 max-h-[calc(100vh-5rem)] overflow-y-auto space-y-6 border rounded-lg p-4 bg-card">
        <h3 className="font-semibold mb-3 text-sm uppercase tracking-wider">
          Categories
        </h3>
        {categories.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No categories available.
          </p>
        ) : (
          <div className="space-y-4">
            {categories.map((cat) => (
              <div key={cat.id}>
                <p className="font-medium text-sm mb-2">{cat.name}</p>
                <ul className="space-y-2 ml-2">
                  {cat.subcategories.map((sub) => (
                    <li key={sub.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`card-sub-${sub.id}`}
                        checked={isSelected(sub.id)}
                        onCheckedChange={() => onSubcategoryChange(sub.id)}
                      />
                      <label
                        htmlFor={`card-sub-${sub.id}`}
                        className="text-sm cursor-pointer select-none"
                      >
                        {sub.name}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {hasFilter && (
          <Button
            variant="link"
            size="sm"
            onClick={onClearFilters}
            className="mt-4 p-0 h-auto text-xs"
          >
            Clear all filters
          </Button>
        )}
      </div>
    ) : (
      <div
        className="sticky top-20 max-h-[calc(100vh-5rem)] overflow-y-auto border-r px-4 py-6 space-y-6"
        style={innerBackground ? { background: innerBackground } : undefined}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Filter</h3>
          {hasFilter && (
            <button
              onClick={onClearFilters}
              className="text-xs text-primary hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        {categories.length === 0 ? (
          <p className="text-xs text-muted-foreground">No categories yet.</p>
        ) : (
          categories.map((cat) => (
            <div key={cat.id}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {cat.name}
              </p>
              <ul
                className={
                  filterMode === "pills"
                    ? "flex flex-wrap gap-1.5"
                    : "space-y-1.5"
                }
              >
                {cat.subcategories.map((sub) => (
                  <li
                    key={sub.id}
                    className={
                      filterMode === "pills"
                        ? "inline-flex"
                        : "flex items-center gap-2"
                    }
                  >
                    <FilterControl
                      id={sub.id}
                      name={sub.name}
                      selected={isSelected(sub.id)}
                      onToggle={() => onSubcategoryChange(sub.id)}
                      mode={filterMode}
                    />
                  </li>
                ))}
              </ul>
              <Separator className="mt-4" />
            </div>
          ))
        )}
      </div>
    );

  return (
    <aside className={`hidden lg:block shrink-0 ${className ?? ""}`}>
      {inner}
    </aside>
  );
}
