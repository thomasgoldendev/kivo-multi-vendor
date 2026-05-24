import { findViolation, FREE_PALETTE } from './limits';
import { getPreset } from './presets';
import type { StoreCustomization } from './customization.types';

describe('findViolation (premium gating)', () => {
  const base = (): StoreCustomization =>
    JSON.parse(JSON.stringify(getPreset('DEFAULT'))) as StoreCustomization;

  it('returns null when nothing changed', () => {
    const current = base();
    const next = base();
    expect(findViolation(current, next)).toBeNull();
  });

  it('allows switching primaryColor to another free-palette value', () => {
    const current = base();
    const next = base();
    next.theme.primaryColor = FREE_PALETTE[2];
    expect(findViolation(current, next)).toBeNull();
  });

  it('rejects a primaryColor outside the free palette', () => {
    const current = base();
    const next = base();
    next.theme.primaryColor = '#123456';
    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('theme.primaryColor');
  });

  it('rejects a font outside the free font allowlist', () => {
    const current = base();
    const next = base();
    next.theme.fontHeading = 'playfair';
    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('theme.fontHeading');
  });

  it('rejects radius changes beyond "soft" for free accounts', () => {
    const current = base();
    const next = base();
    next.theme.radius = 'round';
    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('theme.radius');
  });

  it('rejects editing premium-only fields (banner.heading)', () => {
    const current = base();
    const next = base();
    next.banner.heading = 'New summer collection';
    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('banner.heading');
    expect(v!.reason).toContain('premium accounts');
  });

  it('preserves existing premium values on downgrade (equal values pass)', () => {
    // Simulate a customization that was set during premium and is now read back.
    const current = base();
    current.banner.heading = 'Holiday sale';
    current.footer.socialLinks = [
      { platform: 'instagram', url: 'https://instagram.com/shop' },
    ];

    // The seller re-saves without changing those fields.
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    expect(findViolation(current, next)).toBeNull();
  });

  it('rejects changing a previously-premium field even back to default', () => {
    const current = base();
    current.banner.heading = 'Holiday sale';

    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    next.banner.heading = '';

    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('banner.heading');
  });

  it('rejects filterMode "pills" but allows "checkbox"', () => {
    const current = base();
    current.sidebar.filterMode = 'checkbox';
    const next = base();
    next.sidebar.filterMode = 'pills';
    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('sidebar.filterMode');
  });

  it('rejects productGrid.background set to a custom color', () => {
    const current = base();
    const next = base();
    next.productGrid.background = '#FF0000';
    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('productGrid.background');
  });

  it('rejects productGrid.aspectRatio outside free 1:1', () => {
    const current = base();
    const next = base();
    next.productGrid.aspectRatio = '4:5';
    const v = findViolation(current, next);
    expect(v).not.toBeNull();
    expect(v!.path).toBe('productGrid.aspectRatio');
  });
});
