import { findViolation, FREE_PALETTE } from './limits';
import { upgradeCustomization } from './upgrade';
import type {
  BannerSection,
  ProductGridSection,
  StoreCustomization,
} from './customization.types';

/** A representative v1 customization, upgraded to a v2 base for each test. */
const v1Literal = () => ({
  version: 1,
  announcementBar: {
    enabled: false,
    text: '',
    background: '#111111',
    textColor: '#ffffff',
    link: null,
  },
  theme: {
    primaryColor: FREE_PALETTE[0],
    radius: 'soft',
    fontHeading: 'inter',
    fontBody: 'inter',
  },
  header: {
    showLogo: true,
    logoSize: 'md',
    sticky: false,
    background: 'transparent',
    showBreadcrumbs: true,
  },
  banner: {
    enabled: true,
    imageUrl: null,
    overlay: 'none',
    height: 'medium',
    heading: 'Welcome',
    headingFont: 'inter',
    headingColor: '#ffffff',
    align: 'center',
  },
  sidebar: {
    enabled: true,
    width: 'medium',
    background: '#ffffff',
    innerBackground: '#ffffff',
    textColor: '#111111',
    filterMode: 'checkbox',
    showCategoryCounts: true,
    showPriceRange: true,
  },
  productGrid: {
    background: 'transparent',
    columns: 3,
    cardStyle: 'flat',
    aspectRatio: '1:1',
  },
  footer: {
    enabled: true,
    background: 'transparent',
    contentMd: '',
    socialLinks: [],
  },
});

const base = (): StoreCustomization =>
  JSON.parse(
    JSON.stringify(upgradeCustomization(v1Literal())),
  ) as StoreCustomization;

const banner = (c: StoreCustomization): BannerSection =>
  c.sections.find((s) => s.type === 'banner') as BannerSection;
const grid = (c: StoreCustomization): ProductGridSection =>
  c.sections.find((s) => s.type === 'productGrid') as ProductGridSection;

describe('findViolation (premium gating, v2 sections)', () => {
  it('returns null when nothing changed', () => {
    expect(findViolation(base(), base())).toBeNull();
  });

  // ── Chrome (page-level) constraints ──────────────────────────────────────
  it('allows switching primaryColor to another free-palette value', () => {
    const next = base();
    next.theme.primaryColor = FREE_PALETTE[2];
    expect(findViolation(base(), next)).toBeNull();
  });

  it('rejects a primaryColor outside the free palette', () => {
    const next = base();
    next.theme.primaryColor = '#123456';
    const v = findViolation(base(), next);
    expect(v?.path).toBe('theme.primaryColor');
  });

  it('rejects a font outside the free font allowlist', () => {
    const next = base();
    next.theme.fontHeading = 'playfair';
    expect(findViolation(base(), next)?.path).toBe('theme.fontHeading');
  });

  it('rejects radius changes beyond "soft" for free accounts', () => {
    const next = base();
    next.theme.radius = 'round';
    expect(findViolation(base(), next)?.path).toBe('theme.radius');
  });

  it('rejects sidebar filterMode "pills" but allows "checkbox"', () => {
    const next = base();
    next.sidebar.filterMode = 'pills';
    expect(findViolation(base(), next)?.path).toBe('sidebar.filterMode');
  });

  // ── Section-scoped constraints ───────────────────────────────────────────
  it('rejects editing a premium-only banner field (heading)', () => {
    const next = base();
    banner(next).config.heading = 'New summer collection';
    const v = findViolation(base(), next);
    expect(v?.path).toBe('banner.heading');
    expect(v?.reason).toContain('premium accounts');
  });

  it('rejects a productGrid background set to a custom color', () => {
    const next = base();
    grid(next).config.background = '#FF0000';
    expect(findViolation(base(), next)?.path).toBe('productGrid.background');
  });

  it('rejects a productGrid aspectRatio outside the free 1:1', () => {
    const next = base();
    grid(next).config.aspectRatio = '4:5';
    expect(findViolation(base(), next)?.path).toBe('productGrid.aspectRatio');
  });

  it('preserves an existing premium banner value on downgrade (equal passes)', () => {
    const current = base();
    banner(current).config.heading = 'Holiday sale';
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    expect(findViolation(current, next)).toBeNull();
  });

  it('rejects changing a previously-premium banner field even back to empty', () => {
    const current = base();
    banner(current).config.heading = 'Holiday sale';
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    banner(next).config.heading = '';
    expect(findViolation(current, next)?.path).toBe('banner.heading');
  });

  // ── Free operations on the section array itself ──────────────────────────
  it('allows a free account to reorder sections', () => {
    const next = base();
    next.sections.reverse();
    expect(findViolation(base(), next)).toBeNull();
  });

  it('allows a free account to toggle a section on/off', () => {
    const next = base();
    next.sections[0].enabled = !next.sections[0].enabled;
    expect(findViolation(base(), next)).toBeNull();
  });
});
