import { COUNTRY_BILLING_CONFIGS } from '../membership/config/plans';
import type { IntlCurrencyCode } from '../membership/types';
import type { AccountIntent, OnboardingState, OnboardingStepId, UserProfile } from '../../types';

export interface OnboardingInterestOption {
  id: string;
  label: string;
  description: string;
  /** Mapped root or related category IDs in VYLO's taxonomy */
  categoryIds: string[];
}

export const ONBOARDING_INTEREST_OPTIONS: OnboardingInterestOption[] = [
  {
    id: 'fashion_clothing',
    label: 'Fashion',
    description: 'Menswear, womenswear & independent labels',
    categoryIds: ['fashion_clothing'],
  },
  {
    id: 'shoes_accessories',
    label: 'Shoes & Accessories',
    description: 'Footwear, bags, luggage & leather goods',
    categoryIds: ['shoes_footwear', 'bags_accessories'],
  },
  {
    id: 'electronics',
    label: 'Electronics',
    description: 'Audio gear, cameras, keyboards & studio tech',
    categoryIds: ['electronics'],
  },
  {
    id: 'gaming',
    label: 'Gaming',
    description: 'Consoles, tabletop, toys & retro hardware',
    categoryIds: ['toys_games', 'electronics_gaming_consoles'],
  },
  {
    id: 'home_furniture',
    label: 'Home & Furniture',
    description: 'Lighting, seating, appliances & interior objects',
    categoryIds: ['home_furniture', 'garden_outdoor'],
  },
  {
    id: 'vehicles_automotive',
    label: 'Vehicles',
    description: 'Electric cars, cycles & mobility parts',
    categoryIds: ['vehicles_automotive'],
  },
  {
    id: 'property_housing',
    label: 'Property',
    description: 'Apartments, lofts, rentals & homes',
    categoryIds: ['property_housing'],
  },
  {
    id: 'beauty_personal_care',
    label: 'Beauty',
    description: 'Botanical fragrance, skincare & grooming',
    categoryIds: ['beauty_personal_care'],
  },
  {
    id: 'sports_outdoors',
    label: 'Sports & Outdoors',
    description: 'Cycling, trail gear & performance equipment',
    categoryIds: ['sports_outdoors'],
  },
  {
    id: 'collectibles_antiques',
    label: 'Collectibles',
    description: 'Vintage cameras, watches & archive pieces',
    categoryIds: ['collectibles_antiques'],
  },
  {
    id: 'art_handmade_crafts',
    label: 'Art & Handmade',
    description: 'Ceramics, prints, studio pottery & craft',
    categoryIds: ['art_handmade_crafts'],
  },
  {
    id: 'books_music_entertainment',
    label: 'Books & Entertainment',
    description: 'Monographs, vinyl records & publications',
    categoryIds: ['books_music_entertainment'],
  },
  {
    id: 'other_misc',
    label: 'Other Categories',
    description: 'Office, tools, food & community giveaways',
    categoryIds: ['other_misc', 'diy_tools', 'office_business', 'food_drink', 'free_stuff'],
  },
];

export const SUPPORTED_LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Dutch',
  'Portuguese',
  'Italian',
  'Swedish',
  'Korean',
];

const LOCALE_MAP: Record<string, { countryCode: string; language: string; currency: IntlCurrencyCode }> = {
  'en-us': { countryCode: 'US', language: 'English', currency: 'USD' },
  'en-gb': { countryCode: 'GB', language: 'English', currency: 'GBP' },
  'en-ca': { countryCode: 'CA', language: 'English', currency: 'CAD' },
  'en-au': { countryCode: 'AU', language: 'English', currency: 'AUD' },
  'en-sg': { countryCode: 'SG', language: 'English', currency: 'SGD' },
  'en-za': { countryCode: 'ZA', language: 'English', currency: 'ZAR' },
  'de-de': { countryCode: 'DE', language: 'German', currency: 'EUR' },
  'de-ch': { countryCode: 'CH', language: 'German', currency: 'CHF' },
  'fr-fr': { countryCode: 'FR', language: 'French', currency: 'EUR' },
  'nl-nl': { countryCode: 'NL', language: 'Dutch', currency: 'EUR' },
  'ja-jp': { countryCode: 'JP', language: 'Japanese', currency: 'JPY' },
  'sv-se': { countryCode: 'SE', language: 'Swedish', currency: 'SEK' },
  'pt-br': { countryCode: 'BR', language: 'Portuguese', currency: 'BRL' },
};

const LANGUAGE_FALLBACK_MAP: Record<string, { countryCode: string; language: string; currency: IntlCurrencyCode }> = {
  de: { countryCode: 'DE', language: 'German', currency: 'EUR' },
  fr: { countryCode: 'FR', language: 'French', currency: 'EUR' },
  nl: { countryCode: 'NL', language: 'Dutch', currency: 'EUR' },
  ja: { countryCode: 'JP', language: 'Japanese', currency: 'JPY' },
  sv: { countryCode: 'SE', language: 'Swedish', currency: 'SEK' },
  pt: { countryCode: 'BR', language: 'Portuguese', currency: 'BRL' },
  es: { countryCode: 'US', language: 'Spanish', currency: 'USD' },
  it: { countryCode: 'FR', language: 'Italian', currency: 'EUR' },
  ko: { countryCode: 'SG', language: 'Korean', currency: 'SGD' },
};

export function detectLocaleDefaults(browserLocale?: string): {
  country: string;
  countryCode: string;
  language: string;
  currency: IntlCurrencyCode;
} {
  const rawLocale =
    browserLocale ??
    (typeof navigator !== 'undefined' ? navigator.language : '') ??
    '';
  const normalized = rawLocale.trim().toLowerCase();
  const exact = LOCALE_MAP[normalized];
  const langPrefix = normalized.split('-')[0];
  const matched = exact ?? LANGUAGE_FALLBACK_MAP[langPrefix] ?? {
    countryCode: 'US',
    language: 'English',
    currency: 'USD' as IntlCurrencyCode,
  };

  const countryCfg =
    COUNTRY_BILLING_CONFIGS.find((c) => c.code === matched.countryCode) ??
    COUNTRY_BILLING_CONFIGS[0];

  return {
    country: countryCfg.name,
    countryCode: countryCfg.code,
    language: matched.language,
    currency: matched.currency,
  };
}

export function getOnboardingStepsForIntent(intent: AccountIntent): OnboardingStepId[] {
  if (intent === 'shopping') {
    return ['welcome', 'intent', 'interests', 'profile', 'complete'];
  }
  return ['welcome', 'intent', 'interests', 'profile', 'seller', 'membership', 'complete'];
}

export function getNextOnboardingStep(
  current: OnboardingStepId,
  intent: AccountIntent
): OnboardingStepId {
  const steps = getOnboardingStepsForIntent(intent);
  const idx = steps.indexOf(current);
  if (idx < 0 || idx >= steps.length - 1) return 'complete';
  return steps[idx + 1];
}

export function getPreviousOnboardingStep(
  current: OnboardingStepId,
  intent: AccountIntent
): OnboardingStepId {
  const steps = getOnboardingStepsForIntent(intent);
  const idx = steps.indexOf(current);
  if (idx <= 0) return 'welcome';
  return steps[idx - 1];
}

export function getOnboardingProgressPercent(
  current: OnboardingStepId,
  intent: AccountIntent
): number {
  const steps = getOnboardingStepsForIntent(intent);
  const idx = steps.indexOf(current);
  if (idx <= 0) return Math.round((1 / steps.length) * 100);
  if (current === 'complete') return 100;
  return Math.round(((idx + 1) / steps.length) * 100);
}

export function expandSelectedInterestCategories(selectedOptionIds: string[]): string[] {
  const expanded = new Set<string>();
  for (const optId of selectedOptionIds) {
    const opt = ONBOARDING_INTEREST_OPTIONS.find((o) => o.id === optId);
    if (opt) {
      for (const cid of opt.categoryIds) expanded.add(cid);
    } else {
      expanded.add(optId);
    }
  }
  return Array.from(expanded);
}

export function createInitialUserProfile(browserLocale?: string): UserProfile {
  const locale = detectLocaleDefaults(browserLocale);
  return {
    displayName: '',
    username: '',
    avatarUrl: undefined,
    country: locale.country,
    countryCode: locale.countryCode,
    language: locale.language,
    currency: locale.currency,
  };
}

export function createInitialOnboardingState(intent: AccountIntent = 'both'): OnboardingState {
  const locale = detectLocaleDefaults();
  return {
    status: 'not_started',
    currentStep: 'welcome',
    completedSteps: [],
    skippedSteps: [],
    intent,
    interestCategoryIds: [],
    sellerType: 'individual',
    storeName: '',
    storeDescription: '',
    storeLogoUrl: undefined,
    storeCategoryId: 'other_misc',
    storeLocation: locale.country,
    storeBannerUrl: undefined,
    selectedPlanId: 'free',
    updatedAt: new Date().toISOString(),
  };
}

export async function readImageFileToCompactDataUrl(
  file: File,
  maxDimension = 640
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Select a valid image file.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image.'));
      el.src = objectUrl;
    });
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas unavailable.');
    }
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/webp', 0.86);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
