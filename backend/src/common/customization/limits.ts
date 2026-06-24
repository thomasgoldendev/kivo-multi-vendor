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

function setAt(obj: unknown, path: string, value: unknown): void {
  const segs = path.split('.');
  let cur = obj as Record<string, unknown> | undefined;
  for (let i = 0; i < segs.length - 1; i++) {
    cur = cur?.[segs[i]] as Record<string, unknown> | undefined;
    if (cur == null) return;
  }
  if (cur) cur[segs[segs.length - 1]] = value;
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

/**
 * Coerce a customization into something a free account can save, by construction
 * (so `findViolation(current, clampToFreeTier(design, current))` is always null).
 *
 * Used by AI redesign: the model emits the wider v2 shape, then for a free
 * account we clamp it down rather than hand back an unsavable design.
 *
 * - Allowed-list fields the AI chose within the free set are kept; anything
 *   outside it falls back to the current saved value.
 * - Pure-premium fields (no allowed list) are reset to the current value so
 *   they don't diff. The banner is entirely premium, so the current banner is
 *   preserved verbatim (or dropped if there is none).
 * - Unconstrained content (productIds, contentMd, headings) is left as-is.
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

  const currentBanner = current.sections.find((s) => s.type === 'banner');
  next.sections = next.sections
    .map((section): Section | null => {
      const constraints = FREE_SECTION_CONSTRAINTS[section.type];
      if (!constraints) return section;
      // Banner is entirely premium — preserve the current one (matched by id,
      // kept savable by the equal-value rule) or drop the AI-generated one.
      if (section.type === 'banner') {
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
