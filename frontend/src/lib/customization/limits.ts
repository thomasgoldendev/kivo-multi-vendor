 // Mirror of backend src/common/customization/limits.ts
// Keep the two files in sync manually.

import type {
  AspectRatio,
  FilterMode,
  FontFamily,
  Radius,
  Section,
  SectionType,
  StoreCustomization,
} from "./types";

export const FREE_PALETTE: readonly string[] = [
  "#1E40AF",
  "#111111",
  "#16A34A",
  "#DC2626",
  "#D97706",
  "#9333EA",
];

export const FREE_FONTS: readonly FontFamily[] = ["inter", "system"];
export const FREE_RADII: readonly Radius[] = ["soft"];
export const FREE_FILTER_MODES: readonly FilterMode[] = ["checkbox"];
export const FREE_ASPECT_RATIOS: readonly AspectRatio[] = ["1:1"];
export const FREE_PRESETS: readonly string[] = ["DEFAULT", "MINIMAL"];

/**
 * Returns true if `current` value is free (so the user can keep editing
 * other things without unintentionally violating the constraint).
 * Used by forms that need to render values regardless of tier but
 * disable changes to non-allowed values for free accounts.
 */
export function isPaletteColor(hex: string): boolean {
  return FREE_PALETTE.includes(hex);
}

// ── Free-tier constraints + clamp (mirror of backend limits.ts) ─────────────

interface CustomizationConstraint {
  /** Dotted path into StoreCustomization (chrome) or a section config. */
  path: string;
  /** When present, the value may be anything in this set. */
  allowed?: readonly unknown[];
}

const FREE_CHROME_CONSTRAINTS: readonly CustomizationConstraint[] = [
  { path: "theme.primaryColor", allowed: FREE_PALETTE },
  { path: "theme.fontHeading", allowed: FREE_FONTS },
  { path: "theme.fontBody", allowed: FREE_FONTS },
  { path: "theme.radius", allowed: FREE_RADII },

  { path: "sidebar.innerBackground" },
  { path: "sidebar.textColor" },
  { path: "sidebar.filterMode", allowed: FREE_FILTER_MODES },

  { path: "footer.socialLinks" },
];

const FREE_SECTION_CONSTRAINTS: Partial<
  Record<SectionType, readonly CustomizationConstraint[]>
> = {
  banner: [
    { path: "imageUrl" },
    { path: "heading" },
    { path: "headingFont" },
    { path: "headingColor" },
    { path: "overlay" },
    { path: "align" },
  ],
  productGrid: [
    { path: "background", allowed: ["transparent"] },
    { path: "aspectRatio", allowed: FREE_ASPECT_RATIOS },
  ],
  hero: [
    { path: "layout", allowed: ["centered"] },
    { path: "overlay", allowed: ["none"] },
    { path: "headingFont", allowed: FREE_FONTS },
    { path: "headingColor", allowed: FREE_PALETTE },
    { path: "animation", allowed: ["none"] },
  ],
  featuredProducts: [
    { path: "layout", allowed: ["grid"] },
    { path: "cardStyle", allowed: ["basic"] },
    { path: "accentBadge", allowed: [false] },
  ],
  richText: [
    { path: "font", allowed: FREE_FONTS },
    { path: "textColor", allowed: FREE_PALETTE },
    { path: "dropCap", allowed: [false] },
    { path: "columns", allowed: [1] },
  ],
};

function getAt(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const seg of path.split(".")) {
    cur = (cur as Record<string, unknown> | undefined)?.[seg];
  }
  return cur;
}

function setAt(obj: unknown, path: string, value: unknown): void {
  const segs = path.split(".");
  let cur = obj as Record<string, unknown> | undefined;
  for (let i = 0; i < segs.length - 1; i++) {
    cur = cur?.[segs[i]] as Record<string, unknown> | undefined;
    if (cur == null) return;
  }
  if (cur) cur[segs[segs.length - 1]] = value;
}

/**
 * Coerce a customization into something a free account can save, by
 * construction. Allow-listed fields the design chose within the free set are
 * kept; anything outside it falls back to the current saved value. Pure-premium
 * fields (no allow list) are reset to the current value so they don't diff, and
 * the banner is preserved verbatim from `current` (or dropped if there is none).
 *
 * Used when a free account applies a preset, so the result is always savable.
 * Mirror of backend `clampToFreeTier`.
 */
export function clampToFreeTier(
  design: StoreCustomization,
  current: StoreCustomization,
): StoreCustomization {
  const next = JSON.parse(JSON.stringify(design)) as StoreCustomization;

  for (const { path, allowed } of FREE_CHROME_CONSTRAINTS) {
    if (allowed) {
      if (!allowed.includes(getAt(next, path))) {
        setAt(next, path, getAt(current, path));
      }
    } else {
      setAt(next, path, getAt(current, path));
    }
  }

  const currentBanner = current.sections.find((s) => s.type === "banner");
  next.sections = next.sections
    .map((section): Section | null => {
      const constraints = FREE_SECTION_CONSTRAINTS[section.type];
      if (!constraints) return section;
      if (section.type === "banner") {
        return currentBanner
          ? (JSON.parse(JSON.stringify(currentBanner)) as Section)
          : null;
      }
      const config = {
        ...(section.config as unknown as Record<string, unknown>),
      };
      for (const { path, allowed } of constraints) {
        if (allowed && !allowed.includes(getAt(config, path))) {
          setAt(config, path, allowed[0]);
        }
      }
      return { ...section, config } as unknown as Section;
    })
    .filter((s): s is Section => s !== null);

  return next;
}
