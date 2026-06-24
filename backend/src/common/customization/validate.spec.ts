import 'reflect-metadata';
import { validateCustomization } from './validate';
import { upgradeCustomization } from './upgrade';
import { PRESETS } from './presets';
import type { StoreCustomization } from './customization.types';

const valid = (): StoreCustomization =>
  JSON.parse(JSON.stringify(PRESETS.DEFAULT)) as StoreCustomization;

describe('validateCustomization', () => {
  it('returns null for a valid v2 customization', () => {
    expect(validateCustomization(valid())).toBeNull();
  });

  it('accepts a v2 customization with hero, featured, and rich text sections', () => {
    const c = valid();
    c.sections.push(
      {
        id: 'hero-1',
        type: 'hero',
        enabled: true,
        config: {
          heading: 'Hi',
          subheading: '',
          imageUrl: null,
          ctaLabel: 'Go',
          ctaHref: '#',
          layout: 'split',
          overlay: 'gradient',
          headingFont: 'playfair',
          headingColor: '#222222',
          animation: 'fade',
        },
      },
      {
        id: 'feat-1',
        type: 'featuredProducts',
        enabled: true,
        config: {
          heading: 'Picks',
          productIds: [1, 2],
          layout: 'carousel',
          cardStyle: 'elevated',
          accentBadge: true,
          badgeLabel: 'Hot',
        },
      },
      {
        id: 'rt-1',
        type: 'richText',
        enabled: true,
        config: {
          contentMd: '# Hello',
          font: 'lora',
          textColor: '#333333',
          align: 'center',
          dropCap: true,
          columns: 2,
        },
      },
    );
    expect(validateCustomization(c)).toBeNull();
  });

  it('rejects an unknown (out-of-union) section type', () => {
    const c = valid() as unknown as {
      sections: Array<Record<string, unknown>>;
    };
    c.sections.push({
      id: 'x',
      type: 'carousel3000',
      enabled: true,
      config: {},
    });
    expect(validateCustomization(c as never)).not.toBeNull();
  });

  it('rejects a section whose config is missing required fields', () => {
    const c = valid() as unknown as {
      sections: Array<Record<string, unknown>>;
    };
    c.sections.push({ id: 'hero-1', type: 'hero', enabled: true, config: {} });
    expect(validateCustomization(c as never)).not.toBeNull();
  });

  it('rejects a non-v2 version', () => {
    const c = valid();
    (c as unknown as { version: number }).version = 1;
    expect(validateCustomization(c)).not.toBeNull();
  });

  it('rejects a completely malformed object', () => {
    const c = upgradeCustomization({ banner: {}, footer: {} });
    expect(validateCustomization(c)).not.toBeNull();
  });
});
