import { describe, expect, it } from 'vitest';
import {
  MEMBERSHIP_PLANS,
  canCreateActiveListing,
  canPublishOrReactivateListing,
  getActiveListingCount,
  getDowngradeCatalogPolicy,
  getEntitlementsForPlan,
  hasFeatureEntitlement,
  quotePlanPrice,
} from '../index';
import type { Product } from '../../../types';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: overrides.id ?? 'p-1',
    sku: 'VYL-100',
    title: 'Sample Item',
    category: 'Home',
    categoryId: 'home_furniture',
    price: 100,
    currency: 'USD',
    condition: 'Like new',
    listingStatus: 'active',
    sellerId: 'seller-1',
    origin: 'Berlin, Germany',
    materials: [],
    variants: ['Standard'],
    stock: 1,
    rating: 5,
    likes: 0,
    image: '',
    description: 'Sample',
    keywords: [],
    comments: [],
    ...overrides,
  };
}

describe('Membership entitlements & listing limits', () => {
  it('defines configurable Free, Plus, Business, and extensible Enterprise plans', () => {
    expect(MEMBERSHIP_PLANS.free.monthlyUsdCents).toBe(0);
    expect(MEMBERSHIP_PLANS.plus.monthlyUsdCents).toBe(999);
    expect(MEMBERSHIP_PLANS.business.monthlyUsdCents).toBe(2999);
    expect(MEMBERSHIP_PLANS.enterprise.publiclySelectable).toBe(false);

    expect(getEntitlementsForPlan('free').activeListingLimit).toBe(20);
    expect(getEntitlementsForPlan('plus').activeListingLimit).toBe(150);
    expect(getEntitlementsForPlan('business').activeListingLimit).toBe(1000);
    expect(getEntitlementsForPlan('enterprise').activeListingLimit).toBeNull();
  });

  it('controls advanced features centrally through entitlements', () => {
    expect(hasFeatureEntitlement('free', 'bulkEditing')).toBe(false);
    expect(hasFeatureEntitlement('free', 'csvExport')).toBe(false);
    expect(hasFeatureEntitlement('plus', 'bulkEditing')).toBe(true);
    expect(hasFeatureEntitlement('plus', 'scheduledListings')).toBe(true);
    expect(hasFeatureEntitlement('plus', 'csvImport')).toBe(false);
    expect(hasFeatureEntitlement('business', 'csvImport')).toBe(true);
    expect(hasFeatureEntitlement('business', 'promotionalCampaigns')).toBe(true);
  });

  it('counts only active in-stock listings and enforces plan capacity while allowing edits', () => {
    const sampleProducts = [
      ...Array.from({ length: 20 }, (_, i) => makeProduct({ id: `active-${i}` })),
      makeProduct({ id: 'draft-1', listingStatus: 'draft' }),
      makeProduct({ id: 'sold-1', listingStatus: 'sold', stock: 0 }),
    ];

    const activeCount = getActiveListingCount(sampleProducts);
    expect(activeCount).toBe(20);

    const newCheck = canCreateActiveListing('free', activeCount);
    expect(newCheck.allowed).toBe(false);
    expect(newCheck.isAtOrOverLimit).toBe(true);
    expect(newCheck.recommendedUpgradeTier).toBe('plus');

    // Editing an already-active listing must still be permitted at capacity
    const editExistingCheck = canPublishOrReactivateListing('free', activeCount, true);
    expect(editExistingCheck.allowed).toBe(true);

    // Reactivating a draft/sold item at capacity must be blocked
    const reactivateDraftCheck = canPublishOrReactivateListing('free', activeCount, false);
    expect(reactivateDraftCheck.allowed).toBe(false);

    // Upgrading to Plus immediately unlocks capacity
    expect(canCreateActiveListing('plus', activeCount).allowed).toBe(true);
  });

  it('preserves all existing listings on downgrade with a clear overage policy', () => {
    const policy = getDowngradeCatalogPolicy('free', 34);
    expect(policy.exceedsTargetLimit).toBe(true);
    expect(policy.overageCount).toBe(14);
    expect(policy.preservesExistingListings).toBe(true);
    expect(policy.recommendedActions.length).toBeGreaterThan(0);
  });

  it('quotes international currencies and local tax cleanly', () => {
    const usQuote = quotePlanPrice('plus', 'monthly', 'USD', 'US');
    expect(usQuote.subtotalMinorUnits).toBe(999);
    expect(usQuote.taxMinorUnits).toBe(0);

    const deQuote = quotePlanPrice('plus', 'monthly', 'EUR', 'DE');
    expect(deQuote.taxRatePercent).toBe(19);
    expect(deQuote.totalMinorUnits).toBeGreaterThan(deQuote.subtotalMinorUnits);
  });
});
