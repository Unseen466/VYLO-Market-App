import { describe, expect, it } from 'vitest';
import {
  ONBOARDING_INTEREST_OPTIONS,
  detectLocaleDefaults,
  expandSelectedInterestCategories,
  getNextOnboardingStep,
  getOnboardingProgressPercent,
  getOnboardingStepsForIntent,
} from '../constants';

describe('Onboarding flow & locale defaults', () => {
  it('skips seller and membership steps when intent is shopping-only', () => {
    const shoppingSteps = getOnboardingStepsForIntent('shopping');
    expect(shoppingSteps).not.toContain('seller');
    expect(shoppingSteps).not.toContain('membership');
    expect(getNextOnboardingStep('profile', 'shopping')).toBe('complete');

    const sellingSteps = getOnboardingStepsForIntent('selling');
    expect(sellingSteps).toContain('seller');
    expect(sellingSteps).toContain('membership');
    expect(getNextOnboardingStep('profile', 'selling')).toBe('seller');
  });

  it('includes all 13 onboarding interest groups and expands to taxonomy IDs', () => {
    expect(ONBOARDING_INTEREST_OPTIONS).toHaveLength(13);
    const expanded = expandSelectedInterestCategories(['fashion_clothing', 'gaming']);
    expect(expanded).toContain('fashion_clothing');
    expect(expanded).toContain('toys_games');
    expect(expanded).toContain('electronics_gaming_consoles');
  });

  it('never hardcodes South Africa or ZAR as global default when locale is unknown or US', () => {
    const unknownLocale = detectLocaleDefaults('');
    expect(unknownLocale.countryCode).toBe('US');
    expect(unknownLocale.currency).toBe('USD');
    expect(unknownLocale.language).toBe('English');

    const jpLocale = detectLocaleDefaults('ja-JP');
    expect(jpLocale.countryCode).toBe('JP');
    expect(jpLocale.currency).toBe('JPY');
    expect(jpLocale.language).toBe('Japanese');

    const zaLocale = detectLocaleDefaults('en-ZA');
    expect(zaLocale.countryCode).toBe('ZA');
    expect(zaLocale.currency).toBe('ZAR');
  });

  it('computes onboarding progress accurately across flows', () => {
    expect(getOnboardingProgressPercent('complete', 'both')).toBe(100);
    expect(getOnboardingProgressPercent('welcome', 'shopping')).toBeLessThan(
      getOnboardingProgressPercent('profile', 'shopping')
    );
  });
});
