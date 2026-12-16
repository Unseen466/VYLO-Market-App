import type { Product } from '../../types';
import {
  COUNTRY_BILLING_CONFIGS,
  CURRENCY_CONFIGS,
  MEMBERSHIP_PLANS,
} from './config/plans';
import type {
  BillingInterval,
  BooleanEntitlementKey,
  CountryBillingConfig,
  DowngradeCatalogPolicy,
  InternationalPricingQuote,
  IntlCurrencyCode,
  ListingCapacityCheck,
  MembershipTierId,
  PlanDefinition,
  PlanEntitlements,
  SellerSubscriptionRecord,
} from './types';

export function getPlanDefinition(tierId: MembershipTierId): PlanDefinition {
  return MEMBERSHIP_PLANS[tierId] ?? MEMBERSHIP_PLANS.free;
}

export function getEntitlementsForPlan(tierId: MembershipTierId): PlanEntitlements {
  return getPlanDefinition(tierId).entitlements;
}

export function hasFeatureEntitlement(
  tierId: MembershipTierId,
  feature: BooleanEntitlementKey
): boolean {
  return Boolean(getEntitlementsForPlan(tierId)[feature]);
}

export function getCountryBillingConfig(countryCodeOrName?: string): CountryBillingConfig {
  const normalized = (countryCodeOrName ?? '').trim().toLowerCase();
  const match = COUNTRY_BILLING_CONFIGS.find(
    (c) =>
      c.code.toLowerCase() === normalized ||
      c.name.toLowerCase() === normalized
  );
  return match ?? COUNTRY_BILLING_CONFIGS.find((c) => c.code === 'INTL') ?? COUNTRY_BILLING_CONFIGS[0];
}

export function formatMinorCurrency(
  minorUnits: number,
  currency: IntlCurrencyCode
): string {
  const cfg = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  const divisor = cfg.decimals === 0 ? 1 : 10 ** cfg.decimals;
  const amount = minorUnits / divisor;
  if (amount === 0) {
    return `${cfg.symbol}0`;
  }
  const formatted = amount.toLocaleString(undefined, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  });
  return `${cfg.symbol}${formatted}`;
}

function convertUsdCentsToMinorUnits(
  usdCents: number,
  currency: IntlCurrencyCode
): number {
  const cfg = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  if (usdCents === 0) return 0;
  const usdMajor = usdCents / 100;
  const convertedMajor = usdMajor * cfg.usdRate;
  if (cfg.decimals === 0) {
    return Math.round(convertedMajor / 10) * 10;
  }
  return Math.round(convertedMajor * 100);
}

export function quotePlanPrice(
  tierId: MembershipTierId,
  billingInterval: BillingInterval,
  currency: IntlCurrencyCode,
  countryCode: string
): InternationalPricingQuote {
  const plan = getPlanDefinition(tierId);
  const country = getCountryBillingConfig(countryCode);
  const baseMonthlyUsdCents =
    billingInterval === 'annual' ? plan.annualMonthlyUsdCents : plan.monthlyUsdCents;

  if (baseMonthlyUsdCents === null) {
    return {
      tierId,
      billingInterval,
      currency,
      countryCode: country.code,
      isCustomPricing: true,
      subtotalMinorUnits: 0,
      taxMinorUnits: 0,
      totalMinorUnits: 0,
      taxLabel: country.taxLabel,
      taxRatePercent: country.taxRatePercent,
      formattedSubtotal: plan.customPricingLabel ?? 'Custom pricing',
      formattedTax: 'Per agreement',
      formattedTotal: plan.customPricingLabel ?? 'Custom pricing',
      formattedMonthlyEquivalent: plan.customPricingLabel ?? 'Custom pricing',
      renewalTerms: 'Custom annual or multi-year commercial agreement.',
      cancellationTerms: 'Managed via dedicated account agreement.',
    };
  }

  const monthlyMinorUnits = convertUsdCentsToMinorUnits(baseMonthlyUsdCents, currency);
  const subtotalMinorUnits =
    billingInterval === 'annual' ? monthlyMinorUnits * 12 : monthlyMinorUnits;
  const taxMinorUnits = Math.round(subtotalMinorUnits * (country.taxRatePercent / 100));
  const totalMinorUnits = subtotalMinorUnits + taxMinorUnits;

  return {
    tierId,
    billingInterval,
    currency,
    countryCode: country.code,
    isCustomPricing: false,
    subtotalMinorUnits,
    taxMinorUnits,
    totalMinorUnits,
    taxLabel: country.taxLabel,
    taxRatePercent: country.taxRatePercent,
    formattedSubtotal: formatMinorCurrency(subtotalMinorUnits, currency),
    formattedTax: formatMinorCurrency(taxMinorUnits, currency),
    formattedTotal: formatMinorCurrency(totalMinorUnits, currency),
    formattedMonthlyEquivalent: formatMinorCurrency(monthlyMinorUnits, currency),
    renewalTerms:
      subtotalMinorUnits === 0
        ? 'No recurring charge. Free plan remains active indefinitely.'
        : billingInterval === 'annual'
          ? 'Billed annually when recurring billing is enabled. Renews yearly unless canceled.'
          : 'Billed monthly when recurring billing is enabled. Renews every 30 days unless canceled.',
    cancellationTerms:
      subtotalMinorUnits === 0
        ? 'Downgrade or close seller tools anytime with zero penalty.'
        : 'Cancel anytime. Access continues until the end of the current billing period; existing listings are preserved.',
  };
}

export function getActiveListingCount(products: Product[], sellerId?: string): number {
  return products.filter((p) => {
    if (sellerId && p.sellerId !== sellerId) return false;
    const status = p.listingStatus ?? (p.stock === 0 ? 'sold' : 'active');
    return status === 'active' && p.stock > 0;
  }).length;
}

export function getNextRecommendedUpgradeTier(
  currentTierId: MembershipTierId
): MembershipTierId | null {
  if (currentTierId === 'free') return 'plus';
  if (currentTierId === 'plus') return 'business';
  if (currentTierId === 'business') return 'enterprise';
  return null;
}

export function canCreateActiveListing(
  tierId: MembershipTierId,
  currentActiveCount: number
): ListingCapacityCheck {
  const plan = getPlanDefinition(tierId);
  const limit = plan.entitlements.activeListingLimit;
  const recommendedUpgradeTier = getNextRecommendedUpgradeTier(tierId);

  if (limit === null) {
    return {
      allowed: true,
      tierId,
      currentCount: currentActiveCount,
      limit: null,
      remaining: null,
      usagePercent: 0,
      isNearLimit: false,
      isAtOrOverLimit: false,
      recommendedUpgradeTier: null,
    };
  }

  const remaining = Math.max(0, limit - currentActiveCount);
  const usagePercent = Math.min(100, Math.round((currentActiveCount / Math.max(1, limit)) * 100));
  const isAtOrOverLimit = currentActiveCount >= limit;
  const isNearLimit = !isAtOrOverLimit && usagePercent >= 80;

  return {
    allowed: !isAtOrOverLimit,
    tierId,
    currentCount: currentActiveCount,
    limit,
    remaining,
    usagePercent,
    isNearLimit,
    isAtOrOverLimit,
    reason: isAtOrOverLimit
      ? `You have ${currentActiveCount} of ${limit} active listings on ${plan.name}. Save new items as drafts, pause or mark existing listings sold, or upgrade your plan to publish more.`
      : undefined,
    recommendedUpgradeTier,
  };
}

export function canPublishOrReactivateListing(
  tierId: MembershipTierId,
  currentActiveCount: number,
  wasAlreadyActive: boolean
): ListingCapacityCheck {
  if (wasAlreadyActive) {
    const check = canCreateActiveListing(tierId, currentActiveCount);
    return {
      ...check,
      allowed: true,
      reason: undefined,
    };
  }
  return canCreateActiveListing(tierId, currentActiveCount);
}

export function getDowngradeCatalogPolicy(
  targetTierId: MembershipTierId,
  currentActiveCount: number
): DowngradeCatalogPolicy {
  const targetPlan = getPlanDefinition(targetTierId);
  const targetLimit = targetPlan.entitlements.activeListingLimit;

  if (targetLimit === null || currentActiveCount <= targetLimit) {
    return {
      exceedsTargetLimit: false,
      currentActiveCount,
      targetLimit,
      overageCount: 0,
      preservesExistingListings: true,
      summary: `Your ${currentActiveCount} active listings fit within ${targetPlan.name}'s capacity.`,
      recommendedActions: [],
    };
  }

  const overageCount = currentActiveCount - targetLimit;
  return {
    exceedsTargetLimit: true,
    currentActiveCount,
    targetLimit,
    overageCount,
    preservesExistingListings: true,
    summary: `You currently have ${currentActiveCount} active listings, which is ${overageCount} above ${targetPlan.name}'s ${targetLimit}-listing limit. VYLO will never silently delete your listings.`,
    recommendedActions: [
      'All existing listings stay safely preserved so you can edit or manage inventory anytime.',
      `Pause or mark ${overageCount} listing${overageCount === 1 ? '' : 's'} as sold before publishing new active items.`,
      'Or stay on your current plan to keep publishing above this limit.',
    ],
  };
}

export function createDefaultSubscriptionRecord(
  currency: IntlCurrencyCode = 'USD',
  countryCode = 'US'
): SellerSubscriptionRecord {
  const country = getCountryBillingConfig(countryCode);
  return {
    tierId: 'free',
    billingInterval: 'monthly',
    status: 'active',
    currency,
    countryCode: country.code,
    providerId: country.supportedProviders[0] ?? 'stripe',
    currentPeriodStart: new Date().toISOString(),
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    paymentMethodSummary: null,
    billingHistory: [],
  };
}

export function isTierHigherOrEqual(
  currentTierId: MembershipTierId,
  requiredTierId: MembershipTierId
): boolean {
  const rank: Record<MembershipTierId, number> = {
    free: 0,
    plus: 1,
    business: 2,
    enterprise: 3,
  };
  return rank[currentTierId] >= rank[requiredTierId];
}
