import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";

interface Category {
  id: number;
  name: string;
  subcategories: { id: number; name: string }[];
}

interface StoreFilterSidebarProps {
  categories: Category[];
  selectedSubcategory: number | null;
  onSubcategoryChange: (subId: number | null) => void;
  onClearFilters: () => void;
  /** "default" = minimal sticky sidebar; "card" = bordered card (Classic template) */
  variant?: "default" | "card";
  className?: string;
}

export default function StoreFilterSidebar({
  categories,
  selectedSubcategory,
  onSubcategoryChange,
  onClearFilters,
  variant = "default",
  className,
}: StoreFilterSidebarProps) {
  const inner =
    variant === "card" ? (
      <div className="sticky top-20 space-y-6 border rounded-lg p-4 bg-card">
        <div>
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
                          checked={selectedSubcategory === sub.id}
                          onCheckedChange={() =>
                            onSubcategoryChange(
                              selectedSubcategory === sub.id ? null : sub.id,
                            )
                          }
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
          {selectedSubcategory && (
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
      </div>
    ) : (
      <div className="sticky top-20 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Filter</h3>
          {selectedSubcategory && (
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
              <ul className="space-y-1.5">
                {cat.subcategories.map((sub) => (
                  <li key={sub.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`sub-${sub.id}`}
                      checked={selectedSubcategory === sub.id}
                      onCheckedChange={() =>
                        onSubcategoryChange(
                          selectedSubcategory === sub.id ? null : sub.id,
                        )
                      }
                    />
                    <label
                      htmlFor={`sub-${sub.id}`}
                      className="text-sm cursor-pointer select-none leading-none"
                    >
                      {sub.name}
                    </label>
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
