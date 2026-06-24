import { StoreCustomization } from './customization.types';
import { upgradeCustomization } from './upgrade';

/**
 * Four named presets that seed the customization JSON when a store is first
 * created. The `template` field on `Store` is kept as the *last applied
 * preset name* (for support and analytics); the JSON below is the source of
 * truth for rendering.
 *
 * Defined in the legacy fixed-object form and upgraded to the current v2 shape
 * below, so the migration stays the single source of truth.
 */
const LEGACY_PRESETS = {
  DEFAULT: {
    version: 1,
    announcementBar: {
      enabled: false,
      text: '',
      background: '#1E40AF',
      textColor: '#FFFFFF',
      link: null,
    },
    theme: {
      primaryColor: '#1E40AF',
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
      heading: '',
      headingFont: 'inter',
      headingColor: '#FFFFFF',
      align: 'center',
    },
    sidebar: {
      enabled: true,
      width: 'medium',
      background: '#FFFFFF',
      innerBackground: '#FFFFFF',
      textColor: '#111111',
      filterMode: 'checkbox',
      showCategoryCounts: true,
      showPriceRange: true,
    },
    productGrid: {
      background: 'transparent',
      columns: 3,
      cardStyle: 'shadow',
      aspectRatio: '1:1',
    },
    footer: {
      background: 'transparent',
      enabled: true,
      contentMd: '',
      socialLinks: [],
    },
  },

  MINIMAL: {
    version: 1,
    announcementBar: {
      enabled: false,
      text: '',
      background: '#1E40AF',
      textColor: '#FFFFFF',
      link: null,
    },
    theme: {
      primaryColor: '#111111',
      radius: 'sharp',
      fontHeading: 'inter',
      fontBody: 'inter',
    },
    header: {
      showLogo: true,
      logoSize: 'sm',
      sticky: true,
      background: '#FFFFFF',
      showBreadcrumbs: false,
    },
    banner: {
      enabled: false,
      imageUrl: null,
      overlay: 'none',
      height: 'short',
      heading: '',
      headingFont: 'inter',
      headingColor: '#111111',
      align: 'left',
    },
    sidebar: {
      enabled: true,
      width: 'narrow',
      background: '#FFFFFF',
      innerBackground: '#FFFFFF',
      textColor: '#111111',
      filterMode: 'checkbox',
      showCategoryCounts: false,
      showPriceRange: true,
    },
    productGrid: {
      background: 'transparent',
      columns: 4,
      cardStyle: 'flat',
      aspectRatio: '1:1',
    },
    footer: {
      background: 'transparent',
      enabled: true,
      contentMd: '',
      socialLinks: [],
    },
  },

  MODERN: {
    version: 1,
    announcementBar: {
      enabled: false,
      text: '',
      background: '#1E40AF',
      textColor: '#FFFFFF',
      link: null,
    },
    theme: {
      primaryColor: '#7C3AED',
      radius: 'round',
      fontHeading: 'space-grotesk',
      fontBody: 'inter',
    },
    header: {
      showLogo: true,
      logoSize: 'lg',
      sticky: true,
      background: 'transparent',
      showBreadcrumbs: true,
    },
    banner: {
      enabled: true,
      imageUrl: null,
      overlay: 'dark',
      height: 'tall',
      heading: '',
      headingFont: 'space-grotesk',
      headingColor: '#FFFFFF',
      align: 'center',
    },
    sidebar: {
      enabled: true,
      width: 'wide',
      background: '#FAFAFA',
      innerBackground: '#FFFFFF',
      textColor: '#111111',
      filterMode: 'pills',
      showCategoryCounts: true,
      showPriceRange: true,
    },
    productGrid: {
      background: 'transparent',
      columns: 3,
      cardStyle: 'shadow',
      aspectRatio: '4:5',
    },
    footer: {
      background: '#111111',
      enabled: true,
      contentMd: '',
      socialLinks: [],
    },
  },

  CLASSIC: {
    version: 1,
    announcementBar: {
      enabled: false,
      text: '',
      background: '#1E40AF',
      textColor: '#FFFFFF',
      link: null,
    },
    theme: {
      primaryColor: '#7F1D1D',
      radius: 'soft',
      fontHeading: 'playfair',
      fontBody: 'lora',
    },
    header: {
      showLogo: true,
      logoSize: 'md',
      sticky: false,
      background: '#FBF7F0',
      showBreadcrumbs: true,
    },
    banner: {
      enabled: true,
      imageUrl: null,
      overlay: 'light',
      height: 'medium',
      heading: '',
      headingFont: 'playfair',
      headingColor: '#111111',
      align: 'center',
    },
    sidebar: {
      enabled: true,
      width: 'medium',
      background: '#FBF7F0',
      innerBackground: '#FFFFFF',
      textColor: '#1F1F1F',
      filterMode: 'radio',
      showCategoryCounts: true,
      showPriceRange: true,
    },
    productGrid: {
      background: '#FBF7F0',
      columns: 3,
      cardStyle: 'border',
      aspectRatio: '4:5',
    },
    footer: {
      background: '#FBF7F0',
      enabled: true,
      contentMd: '',
      socialLinks: [],
    },
  },
};

export const PRESETS = {
  DEFAULT: upgradeCustomization(LEGACY_PRESETS.DEFAULT),
  MINIMAL: upgradeCustomization(LEGACY_PRESETS.MINIMAL),
  MODERN: upgradeCustomization(LEGACY_PRESETS.MODERN),
  CLASSIC: upgradeCustomization(LEGACY_PRESETS.CLASSIC),
} satisfies Record<string, StoreCustomization>;

export type PresetName = keyof typeof PRESETS;

export function getPreset(name: string): StoreCustomization {
  return PRESETS[name as PresetName] ?? PRESETS.DEFAULT;
}
