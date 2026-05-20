import type {
  AspectRatio,
  FilterMode,
  FontFamily,
  Radius,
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

export const FREE_CONSTRAINTS: readonly CustomizationConstraint[] = [
  { path: 'theme.primaryColor', allowed: FREE_PALETTE },
  { path: 'theme.fontHeading', allowed: FREE_FONTS },
  { path: 'theme.fontBody', allowed: FREE_FONTS },
  { path: 'theme.radius', allowed: FREE_RADII },

  { path: 'banner.imageUrl' },
  { path: 'banner.heading' },
  { path: 'banner.headingFont' },
  { path: 'banner.headingColor' },
  { path: 'banner.overlay' },
  { path: 'banner.align' },

  { path: 'sidebar.innerBackground' },
  { path: 'sidebar.textColor' },
  { path: 'sidebar.filterMode', allowed: FREE_FILTER_MODES },

  { path: 'productGrid.background', allowed: ['transparent'] },
  { path: 'productGrid.aspectRatio', allowed: FREE_ASPECT_RATIOS },

  { path: 'footer.socialLinks' },
];

function getAt(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const seg of path.split('.')) {
    cur = (cur as Record<string, unknown> | undefined)?.[seg];
  }
  return cur;
}

/**
 * Returns the first constraint violation, or null if the change is allowed
 * for a free account. Caller throws BadRequestException with the violation.
 */
export function findViolation(
  current: StoreCustomization,
  next: StoreCustomization,
): { path: string; reason: string } | null {
  for (const { path, allowed } of FREE_CONSTRAINTS) {
    const cur = getAt(current, path);
    const nxt = getAt(next, path);

    // Equal → fine.
    if (JSON.stringify(cur) === JSON.stringify(nxt)) continue;

    // Changed but in the allowlist → fine.
    if (allowed && allowed.includes(nxt)) continue;

    return {
      path,
      reason: allowed
        ? `"${path}" must be one of: ${allowed.join(', ')}`
        : `"${path}" can only be edited by premium accounts`,
    };
  }
  return null;
}
