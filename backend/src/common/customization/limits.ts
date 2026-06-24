import type {
  AspectRatio,
  FilterMode,
  FontFamily,
  Radius,
  Section,
  SectionType,
  StoreCustomization,
} from './customization.types';

/** Curated palette free accounts may choose from for `theme.primaryColor`. */
export const FREE_PALETTE: readonly string[] = [
  '#1E40AF', // brand blue
  '#111111', // ink
  '#16A34A', // green
  '#DC2626', // red
  '#D97706', // amber
  '#9333EA', // purple
];

export const FREE_FONTS: readonly FontFamily[] = ['inter', 'system'];
export const FREE_RADII: readonly Radius[] = ['soft'];
export const FREE_FILTER_MODES: readonly FilterMode[] = ['checkbox'];
export const FREE_ASPECT_RATIOS: readonly AspectRatio[] = ['1:1'];
export const FREE_PRESETS: readonly string[] = ['DEFAULT', 'MINIMAL'];

/**
 * Per-field constraints for free accounts. The validator compares the new
 * value against the current saved value:
 *
 * - If they're equal → allowed (preserves any premium-era data on downgrade)
 * - Else, if `allowed` is set → new value must be in `allowed`
 * - Else → rejected (premium-only field, cannot change)
 *
 * The diff-based check means an existing premium customization remains
 * visible to visitors even after the seller's subscription expires; the
 * seller just can't modify those fields anymore.
 */
export interface CustomizationConstraint {
  /** Dotted path into StoreCustomization, e.g. "banner.heading". */
  path: string;
  /** When present, the new value may be anything in this set. */
  allowed?: readonly unknown[];
}

/** Constraints on the page-level chrome (dotted paths into the root object). */
export const FREE_CHROME_CONSTRAINTS: readonly CustomizationConstraint[] = [
  { path: 'theme.primaryColor', allowed: FREE_PALETTE },
  { path: 'theme.fontHeading', allowed: FREE_FONTS },
  { path: 'theme.fontBody', allowed: FREE_FONTS },
  { path: 'theme.radius', allowed: FREE_RADII },

  { path: 'sidebar.innerBackground' },
  { path: 'sidebar.textColor' },
  { path: 'sidebar.filterMode', allowed: FREE_FILTER_MODES },

  { path: 'footer.socialLinks' },
];

/**
 * Constraints on a section's `config`, keyed by section type. Paths are
 * relative to the section's `config` object and apply to every instance of
 * that type. Reordering and toggling `enabled` carry no constraint, so both
 * are free operations.
 */
export const FREE_SECTION_CONSTRAINTS: Partial<
  Record<SectionType, readonly CustomizationConstraint[]>
> = {
  banner: [
    { path: 'imageUrl' },
    { path: 'heading' },
    { path: 'headingFont' },
    { path: 'headingColor' },
    { path: 'overlay' },
    { path: 'align' },
  ],
  productGrid: [
    { path: 'background', allowed: ['transparent'] },
    { path: 'aspectRatio', allowed: FREE_ASPECT_RATIOS },
  ],
  hero: [
    { path: 'layout', allowed: ['centered'] },
    { path: 'overlay', allowed: ['none'] },
    { path: 'headingFont', allowed: FREE_FONTS },
    { path: 'headingColor', allowed: FREE_PALETTE },
    { path: 'animation', allowed: ['none'] },
  ],
  // Picking products + heading/badgeLabel are free; the eye-catching styling
  // (layouts, card treatments, accent badge) is premium-only.
  featuredProducts: [
    { path: 'layout', allowed: ['grid'] },
    { path: 'cardStyle', allowed: ['basic'] },
    { path: 'accentBadge', allowed: [false] },
  ],
  // Content (contentMd) + alignment are free; custom typography, the
  // decorative drop-cap, and multi-column flow are premium-only.
  richText: [
    { path: 'font', allowed: FREE_FONTS },
    { path: 'textColor', allowed: FREE_PALETTE },
    { path: 'dropCap', allowed: [false] },
    { path: 'columns', allowed: [1] },
  ],
};

function getAt(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const seg of path.split('.')) {
    cur = (cur as Record<string, unknown> | undefined)?.[seg];
  }
  return cur;
}

interface Violation {
  path: string;
  reason: string;
}

function checkConstraint(
  reportPath: string,
  cur: unknown,
  nxt: unknown,
  hasCurrent: boolean,
  allowed?: readonly unknown[],
): Violation | null {
  // Equal to the saved value → fine (preserves premium-era data on downgrade).
  if (hasCurrent && JSON.stringify(cur) === JSON.stringify(nxt)) return null;
  // Changed but within the allowlist → fine.
  if (allowed && allowed.includes(nxt)) return null;
  return {
    path: reportPath,
    reason: allowed
      ? `"${reportPath}" must be one of: ${allowed.join(', ')}`
      : `"${reportPath}" can only be edited by premium accounts`,
  };
}

/**
 * Returns the first constraint violation, or null if the change is allowed
 * for a free account. Caller throws BadRequestException with the violation.
 */
export function findViolation(
  current: StoreCustomization,
  next: StoreCustomization,
): Violation | null {
  // 1. Page-level chrome.
  for (const { path, allowed } of FREE_CHROME_CONSTRAINTS) {
    const v = checkConstraint(
      path,
      getAt(current, path),
      getAt(next, path),
      true,
      allowed,
    );
    if (v) return v;
  }

  // 2. Sections — matched by id so reordering is free.
  const currentById = new Map<string, Section>(
    current.sections.map((s) => [s.id, s]),
  );
  for (const section of next.sections) {
    const constraints = FREE_SECTION_CONSTRAINTS[section.type];
    if (!constraints) continue;
    const currentSection = currentById.get(section.id);
    for (const { path, allowed } of constraints) {
      const v = checkConstraint(
        `${section.type}.${path}`,
        currentSection ? getAt(currentSection.config, path) : undefined,
        getAt(section.config, path),
        Boolean(currentSection),
        allowed,
      );
      if (v) return v;
    }
  }

  return null;
}
