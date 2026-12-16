import type { CurrencyCode } from '../categories/types/category';

export type MembershipTierId = 'free' | 'plus' | 'business' | 'enterprise';

export type BillingInterval = 'monthly' | 'annual';

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'pending_provider';

export type IntlCurrencyCode =
  | CurrencyCode
  | 'CAD'
  | 'AUD'
  | 'CHF'
  | 'SGD'
  | 'SEK'
  | 'BRL'
  | 'ZAR';

export type PaymentProviderId =
  | 'stripe'
  | 'paypal'
  | 'adyen'
  | 'paystack'
  | 'manual_invoice';

export type AnalyticsAccessLevel = 'basic' | 'advanced' | 'enterprise';
export type StorefrontCustomizationLevel = 'basic' | 'enhanced' | 'full';
export type SupportTier = 'standard' | 'priority_seller' | 'priority_business' | 'dedicated';

export interface PlanEntitlements {
  /** Maximum active listings allowed; null means custom / unlimited (Enterprise) */
  activeListingLimit: number | null;
  analyticsLevel: AnalyticsAccessLevel;
  bulkEditing: boolean;
  bulkInventoryManagement: boolean;
  listingDuplication: boolean;
  scheduledListings: boolean;
  storefrontCustomization: StorefrontCustomizationLevel;
  savedListingTemplates: boolean;
  csvExport: boolean;
  csvImport: boolean;
  /** Maximum staff seats; null means custom / unlimited */
  staffAccountsLimit: number | null;
  advancedReporting: boolean;
  promotionalCampaigns: boolean;
  automatedListingTools: boolean;
  supportTier: SupportTier;
}

export type BooleanEntitlementKey = {
  [K in keyof PlanEntitlements]: PlanEntitlements[K] extends boolean ? K : never;
}[keyof PlanEntitlements];

export interface PlanDefinition {
  id: MembershipTierId;
  name: string;
  tagline: string;
  audience: string;
  /** Base monthly price in USD cents (configurable in plans.ts) */
  monthlyUsdCents: number | null;
  /** Equivalent monthly price when billed annually, in USD cents */
  annualMonthlyUsdCents: number | null;
  recommendedForFirstTime?: boolean;
  /** Whether self-serve selection is enabled in UI */
  publiclySelectable: boolean;
  customPricingLabel?: string;
  entitlements: PlanEntitlements;
  highlights: string[];
}

export interface CurrencyConfig {
  code: IntlCurrencyCode;
  symbol: string;
  name: string;
  /** Multiplier from 1 USD (configurable for international localization) */
  usdRate: number;
  decimals: number;
}

export interface CountryBillingConfig {
  code: string;
  name: string;
  defaultCurrency: IntlCurrencyCode;
  defaultLanguage: string;
  taxLabel: string;
  taxRatePercent: number;
  taxIncludedInDisplay: boolean;
  supportedProviders: PaymentProviderId[];
}

export interface InternationalPricingQuote {
  tierId: MembershipTierId;
  billingInterval: BillingInterval;
  currency: IntlCurrencyCode;
  countryCode: string;
  isCustomPricing: boolean;
  subtotalMinorUnits: number;
  taxMinorUnits: number;
  totalMinorUnits: number;
  taxLabel: string;
  taxRatePercent: number;
  formattedSubtotal: string;
  formattedTax: string;
  formattedTotal: string;
  formattedMonthlyEquivalent: string;
  renewalTerms: string;
  cancellationTerms: string;
}

export interface BillingInvoiceRecord {
  id: string;
  issuedAt: string;
  tierId: MembershipTierId;
  billingInterval: BillingInterval;
  amountFormatted: string;
  status: 'paid' | 'open' | 'void';
  isDevelopmentSample?: boolean;
}

export interface SellerSubscriptionRecord {
  tierId: MembershipTierId;
  billingInterval: BillingInterval;
  status: SubscriptionStatus;
  currency: IntlCurrencyCode;
  countryCode: string;
  providerId: PaymentProviderId;
  currentPeriodStart: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  paymentMethodSummary: string | null;
  billingHistory: BillingInvoiceRecord[];
}

export interface ListingCapacityCheck {
  allowed: boolean;
  tierId: MembershipTierId;
  currentCount: number;
  limit: number | null;
  remaining: number | null;
  usagePercent: number;
  isNearLimit: boolean;
  isAtOrOverLimit: boolean;
  reason?: string;
  recommendedUpgradeTier: MembershipTierId | null;
}

export interface DowngradeCatalogPolicy {
  exceedsTargetLimit: boolean;
  currentActiveCount: number;
  targetLimit: number | null;
  overageCount: number;
  preservesExistingListings: true;
  summary: string;
  recommendedActions: string[];
}

export interface SubscriptionProviderInfo {
  id: PaymentProviderId;
  displayName: string;
  description: string;
  supportedRegionsLabel: string;
  supportsRecurringBilling: boolean;
  isConfigured: boolean;
}

export interface SubscriptionProviderAdapter {
  readonly info: SubscriptionProviderInfo;
  createCheckoutSession: (params: {
    userId?: string;
    tierId: MembershipTierId;
    billingInterval: BillingInterval;
    currency: IntlCurrencyCode;
    countryCode: string;
  }) => Promise<{
    mode: 'live_checkout' | 'provider_unconfigured';
    checkoutUrl?: string;
    message: string;
  }>;
  createPortalSession: (params: {
    userId?: string;
    countryCode: string;
  }) => Promise<{
    mode: 'live_portal' | 'provider_unconfigured';
    portalUrl?: string;
    message: string;
  }>;
}

export type AddOnServiceId =
  | 'promoted_listing'
  | 'featured_storefront'
  | 'ai_listing_assist'
  | 'marketing_tools'
  | 'ad_campaigns';

export interface AddOnServiceDefinition {
  id: AddOnServiceId;
  name: string;
  disclosureLabel: string;
  description: string;
  pricingModelLabel: string;
  preservesOrganicRanking: boolean;
  requiresBillingProvider: boolean;
}
