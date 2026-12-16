import { useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Check,
  CreditCard,
  Globe2,
  Info,
  Receipt,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ADD_ON_SERVICES,
  ALL_PLAN_ORDER,
  COUNTRY_BILLING_CONFIGS,
  CURRENCY_CONFIGS,
  MEMBERSHIP_PLANS,
  PAYMENT_PROVIDERS,
  SELF_SERVE_PLAN_ORDER,
  createSubscriptionProviderAdapter,
  getCountryBillingConfig,
  getDowngradeCatalogPolicy,
  isTierHigherOrEqual,
  quotePlanPrice,
  type BillingInterval,
  type IntlCurrencyCode,
  type MembershipTierId,
  type PaymentProviderId,
  type SellerSubscriptionRecord,
} from '../features/membership';

interface MembershipBillingPanelProps {
  subscription: SellerSubscriptionRecord;
  activeListingsCount: number;
  onChangePlan: (
    nextTierId: MembershipTierId,
    options?: { billingInterval?: BillingInterval }
  ) => void;
  onChangeInterval: (interval: BillingInterval) => void;
  onChangeRegionBilling: (patch: {
    countryCode?: string;
    currency?: IntlCurrencyCode;
    providerId?: PaymentProviderId;
  }) => void;
  onToggleCancelAtPeriodEnd: () => void;
}

const ENTITLEMENT_MATRIX: Array<{
  label: string;
  values: Record<'free' | 'plus' | 'business', string>;
}> = [
  {
    label: 'Active listing limit',
    values: { free: '20', plus: '150', business: '1,000' },
  },
  {
    label: 'Analytics & performance',
    values: { free: 'Basic', plus: 'Advanced', business: 'Advanced + Reports' },
  },
  {
    label: 'Bulk edit & inventory',
    values: { free: '—', plus: 'Included', business: 'Included' },
  },
  {
    label: 'Listing duplication & templates',
    values: { free: '—', plus: 'Included', business: 'Included' },
  },
  {
    label: 'Scheduled listings',
    values: { free: '—', plus: 'Included', business: 'Included' },
  },
  {
    label: 'Storefront customisation',
    values: { free: 'Basic', plus: 'Enhanced', business: 'Full branding' },
  },
  {
    label: 'CSV export / import',
    values: { free: '—', plus: 'Export', business: 'Import & Export' },
  },
  {
    label: 'Staff accounts',
    values: { free: '1', plus: '1', business: 'Up to 5' },
  },
  {
    label: 'Promotional campaigns & automation',
    values: { free: '—', plus: '—', business: 'Included' },
  },
  {
    label: 'Support level',
    values: { free: 'Standard', plus: 'Priority seller', business: 'Priority business' },
  },
];

export function MembershipBillingPanel({
  subscription,
  activeListingsCount,
  onChangePlan,
  onChangeInterval,
  onChangeRegionBilling,
  onToggleCancelAtPeriodEnd,
}: MembershipBillingPanelProps) {
  const [pendingTargetTier, setPendingTargetTier] = useState<MembershipTierId | null>(null);
  const [providerNotice, setProviderNotice] = useState<string | null>(null);
  const [enterpriseRequested, setEnterpriseRequested] = useState(false);

  const currentPlan = MEMBERSHIP_PLANS[subscription.tierId];
  const countryConfig = getCountryBillingConfig(subscription.countryCode);
  const currentQuote = quotePlanPrice(
    subscription.tierId,
    subscription.billingInterval,
    subscription.currency,
    subscription.countryCode
  );
  const activeLimit = currentPlan.entitlements.activeListingLimit;
  const usagePercent =
    activeLimit === null
      ? 0
      : Math.min(100, Math.round((activeListingsCount / Math.max(1, activeLimit)) * 100));

  const pendingQuote = pendingTargetTier
    ? quotePlanPrice(
        pendingTargetTier,
        subscription.billingInterval,
        subscription.currency,
        subscription.countryCode
      )
    : null;
  const pendingDowngradePolicy = pendingTargetTier
    ? getDowngradeCatalogPolicy(pendingTargetTier, activeListingsCount)
    : null;
  const isPendingDowngrade =
    pendingTargetTier !== null && !isTierHigherOrEqual(pendingTargetTier, subscription.tierId);

  const handleManagePaymentMethod = async () => {
    const adapter = createSubscriptionProviderAdapter(subscription.providerId);
    const res = await adapter.createPortalSession({
      countryCode: subscription.countryCode,
    });
    setProviderNotice(res.message);
  };

  const handleConfirmPlanChange = async () => {
    if (!pendingTargetTier) return;
    if (pendingTargetTier !== 'free') {
      const adapter = createSubscriptionProviderAdapter(subscription.providerId);
      const res = await adapter.createCheckoutSession({
        tierId: pendingTargetTier,
        billingInterval: subscription.billingInterval,
        currency: subscription.currency,
        countryCode: subscription.countryCode,
      });
      if (res.mode === 'provider_unconfigured') {
        setProviderNotice(res.message);
      }
    }
    onChangePlan(pendingTargetTier, { billingInterval: subscription.billingInterval });
    setPendingTargetTier(null);
  };

  return (
    <div className="space-y-6">
      {/* Current Subscription & Usage Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                Current membership
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                  {currentPlan.name}
                </h2>
                <span className="font-mono text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                  {subscription.cancelAtPeriodEnd
                    ? 'Canceling at period end'
                    : subscription.status === 'pending_provider'
                      ? 'Preview active · billing provider pending'
                      : 'Active'}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                {currentPlan.tagline}
              </p>
            </div>

            <div className="text-right">
              <p className="font-money text-2xl font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                {currentQuote.formattedMonthlyEquivalent}
                <span className="font-sans text-xs font-normal text-[#52525B] dark:text-[#A1A1AA]">
                  /mo
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#71717A]">
                {subscription.tierId === 'free' ? (
                  'Free forever'
                ) : subscription.billingInterval === 'annual' ? (
                  <>
                    <span className="font-money tabular-nums">
                      {currentQuote.formattedSubtotal}
                    </span>
                    /yr + {currentQuote.taxLabel}
                  </>
                ) : (
                  `Monthly + ${currentQuote.taxLabel}`
                )}
              </p>
            </div>
          </div>

          {/* Active Listing Capacity Meter */}
          <div className="mt-5 rounded-2xl bg-[#F5F5F7] p-4 dark:bg-[#1D1D24]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#111115] dark:text-[#F4F4F5]">
                Active listing capacity
              </span>
              <span className="font-money text-xs font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                {activeLimit === null
                  ? `${activeListingsCount} active (Custom)`
                  : `${activeListingsCount} / ${activeLimit} active listings`}
              </span>
            </div>
            {activeLimit !== null && (
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E4E6EC] dark:bg-[#272730]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    activeListingsCount >= activeLimit
                      ? 'bg-[#DC2626]'
                      : usagePercent >= 80
                        ? 'bg-[#D97706]'
                        : 'bg-[#10B981]'
                  }`}
                  style={{ width: `${Math.max(activeListingsCount > 0 ? 4 : 0, usagePercent)}%` }}
                />
              </div>
            )}
            {activeLimit !== null && activeListingsCount > activeLimit && (
              <p className="mt-2.5 text-xs text-[#D97706] dark:text-[#FBBF24]">
                Your catalogue currently has {activeListingsCount - activeLimit} more active
                listings than your plan limit. Existing listings remain preserved and editable; pause
                or mark items sold, or upgrade before publishing new active listings.
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <div>
              {subscription.currentPeriodEnd ? (
                <span>
                  {subscription.cancelAtPeriodEnd ? 'Ends on ' : 'Next scheduled cycle: '}
                  <strong className="font-money tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                    {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                  </strong>
                </span>
              ) : (
                <span>{currentQuote.renewalTerms}</span>
              )}
            </div>

            {subscription.tierId !== 'free' && (
              <button
                type="button"
                onClick={onToggleCancelAtPeriodEnd}
                className="font-medium text-[#52525B] underline underline-offset-4 cursor-pointer hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
              >
                {subscription.cancelAtPeriodEnd ? 'Resume plan' : 'Cancel renewal'}
              </button>
            )}
          </div>
        </div>

        {/* Regional Currency, Tax & Payment Provider Settings */}
        <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#111115] dark:text-[#F4F4F5]">
              Region, Currency &amp; Billing
            </h3>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="billing-country"
                className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                Billing country
              </label>
              <select
                id="billing-country"
                value={subscription.countryCode}
                onChange={(e) => {
                  const cfg = getCountryBillingConfig(e.target.value);
                  onChangeRegionBilling({
                    countryCode: cfg.code,
                    currency: cfg.defaultCurrency,
                    providerId: cfg.supportedProviders[0] ?? 'stripe',
                  });
                }}
                className="mt-1 min-h-[40px] w-full rounded-xl bg-[#F0F1F4] px-3 text-xs text-[#111115] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5]"
              >
                {COUNTRY_BILLING_CONFIGS.map((c) => (
                  <option
                    key={c.code}
                    value={c.code}
                    className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                  >
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="billing-currency"
                className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                Display currency
              </label>
              <select
                id="billing-currency"
                value={subscription.currency}
                onChange={(e) =>
                  onChangeRegionBilling({ currency: e.target.value as IntlCurrencyCode })
                }
                className="mt-1 min-h-[40px] w-full rounded-xl bg-[#F0F1F4] px-3 text-xs text-[#111115] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5]"
              >
                {Object.values(CURRENCY_CONFIGS).map((cur) => (
                  <option
                    key={cur.code}
                    value={cur.code}
                    className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                  >
                    {cur.code} ({cur.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label
              htmlFor="billing-provider"
              className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]"
            >
              Regional payment provider ({countryConfig.name})
            </label>
            <select
              id="billing-provider"
              value={subscription.providerId}
              onChange={(e) =>
                onChangeRegionBilling({ providerId: e.target.value as PaymentProviderId })
              }
              className="mt-1 min-h-[40px] w-full rounded-xl bg-[#F0F1F4] px-3 text-xs text-[#111115] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5]"
            >
              {countryConfig.supportedProviders.map((pid) => {
                const info = PAYMENT_PROVIDERS[pid];
                return (
                  <option
                    key={pid}
                    value={pid}
                    className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                  >
                    {info.displayName}
                  </option>
                );
              })}
            </select>
            <p className="mt-1 text-[11px] text-[#71717A]">
              {PAYMENT_PROVIDERS[subscription.providerId].description} · Tax: {countryConfig.taxLabel}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {subscription.paymentMethodSummary ?? 'No live payment method connected'}
            </span>
            <button
              type="button"
              onClick={() => void handleManagePaymentMethod()}
              className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Payment method</span>
            </button>
          </div>
        </div>
      </div>

      {providerNotice && (
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-[#10B981]/12 px-4 py-3 text-xs text-[#042F2E] dark:bg-[#10B981]/15 dark:text-[#D1FAE5]">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <p>{providerNotice}</p>
          </div>
          <button
            type="button"
            onClick={() => setProviderNotice(null)}
            aria-label="Dismiss notice"
            className="shrink-0 cursor-pointer opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Plan Comparison Cards */}
      <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
              Compare seller memberships
            </h3>
            <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Free users keep full access to organic discovery. Upgrade only when your inventory or
              team needs scale tools.
            </p>
          </div>

          <div className="inline-flex rounded-full bg-[#ECEEF2] p-1 dark:bg-[#1D1D23]">
            {(['monthly', 'annual'] as const).map((interval) => (
              <button
                key={interval}
                type="button"
                onClick={() => onChangeInterval(interval)}
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium capitalize cursor-pointer transition-colors ${
                  subscription.billingInterval === interval
                    ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                    : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {interval === 'annual' ? 'Annual billing' : 'Monthly billing'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {SELF_SERVE_PLAN_ORDER.map((tierId) => {
            const plan = MEMBERSHIP_PLANS[tierId];
            const quote = quotePlanPrice(
              tierId,
              subscription.billingInterval,
              subscription.currency,
              subscription.countryCode
            );
            const isCurrent = subscription.tierId === tierId;
            const isUpgrade =
              !isCurrent && !isTierHigherOrEqual(subscription.tierId, tierId);

            return (
              <div
                key={tierId}
                className={`flex flex-col justify-between rounded-2xl p-5 transition-colors ${
                  isCurrent
                    ? 'bg-[#10B981]/12 dark:bg-[#10B981]/16'
                    : 'bg-[#F5F5F7] dark:bg-[#1D1D24]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
                      {plan.name}
                    </h4>
                    {isCurrent ? (
                      <span className="text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                        Current plan
                      </span>
                    ) : plan.recommendedForFirstTime ? (
                      <span className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                        First-time sellers
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    {plan.audience}
                  </p>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-money text-2xl font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                      {quote.formattedMonthlyEquivalent}
                    </span>
                    <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">/ month</span>
                  </div>
                  <p className="mt-0.5 font-money text-[11px] tabular-nums text-[#71717A]">
                    {quote.subtotalMinorUnits === 0
                      ? 'No recurring fee'
                      : subscription.billingInterval === 'annual'
                        ? `${quote.formattedSubtotal}/yr + ${quote.taxLabel}`
                        : `Excl. ${quote.taxLabel}`}
                  </p>

                  <ul className="mt-4 space-y-2 text-xs text-[#3F3F46] dark:text-[#D4D4D8]">
                    {plan.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]"
                          aria-hidden="true"
                        />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-2">
                  {isCurrent ? (
                    <button
                      type="button"
                      disabled
                      className="min-h-[42px] w-full rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#059669] dark:bg-[#16161B] dark:text-[#34D399]"
                    >
                      Active plan
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingTargetTier(tierId)}
                      className={`btn-tactile min-h-[42px] w-full rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
                        isUpgrade
                          ? 'bg-[#10B981] text-[#042F2E] hover:bg-[#34D399]'
                          : 'bg-white text-[#111115] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#22222A]'
                      }`}
                    >
                      {isUpgrade ? `Upgrade to ${plan.name}` : `Downgrade to ${plan.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Concrete Feature Comparison Matrix */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[#52525B] dark:text-[#A1A1AA]">
                <th className="py-2.5 pr-4 font-semibold">Feature &amp; entitlement</th>
                {SELF_SERVE_PLAN_ORDER.map((id) => (
                  <th key={id} className="py-2.5 px-3 font-semibold">
                    {MEMBERSHIP_PLANS[id].name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.05]">
              {ENTITLEMENT_MATRIX.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pr-4 font-medium text-[#111115] dark:text-[#F4F4F5]">
                    {row.label}
                  </td>
                  <td className="py-2.5 px-3 font-money tabular-nums text-[#3F3F46] dark:text-[#D4D4D8]">
                    {row.values.free}
                  </td>
                  <td className="py-2.5 px-3 font-money tabular-nums text-[#3F3F46] dark:text-[#D4D4D8]">
                    {row.values.plus}
                  </td>
                  <td className="py-2.5 px-3 font-money tabular-nums text-[#059669] dark:text-[#34D399]">
                    {row.values.business}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Extensible Enterprise Row */}
        {ALL_PLAN_ORDER.includes('enterprise') && (
          <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl bg-[#F5F5F7] p-4 dark:bg-[#1D1D24] sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Building2
                className="mt-0.5 h-5 w-5 shrink-0 text-[#059669] dark:text-[#34D399]"
                aria-hidden="true"
              />
              <div>
                <p className="font-display text-sm font-bold text-[#111115] dark:text-[#F4F4F5]">
                  {MEMBERSHIP_PLANS.enterprise.name} — Custom pricing
                </p>
                <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  {MEMBERSHIP_PLANS.enterprise.highlights.join(' · ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEnterpriseRequested(true)}
              className="btn-tactile inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#111115] cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#22222A]"
            >
              <span>{enterpriseRequested ? 'Interest noted' : 'Request Enterprise info'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Billing History & Optional Growth Services */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#111115] dark:text-[#F4F4F5]">
              Billing history
            </h3>
          </div>

          {subscription.billingHistory.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-[#F5F5F7] p-4 text-xs leading-relaxed text-[#52525B] dark:bg-[#1D1D24] dark:text-[#A1A1AA]">
              No billing invoices yet. Real recurring invoices and receipts will appear here once a
              live payment provider and webhook endpoint are connected.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-black/[0.06] dark:divide-white/[0.05]">
              {subscription.billingHistory.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-[#111115] dark:text-[#F4F4F5]">
                      {MEMBERSHIP_PLANS[inv.tierId].name} ({inv.billingInterval})
                    </p>
                    <p className="text-[11px] text-[#71717A]">
                      {new Date(inv.issuedAt).toLocaleDateString()} · {inv.status}
                    </p>
                  </div>
                  <span className="font-money font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                    {inv.amountFormatted}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-start gap-2 text-[11px] text-[#71717A]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <span>{currentQuote.cancellationTerms}</span>
          </div>
        </div>

        {/* Optional Future Monetisation Add-ons */}
        <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#111115] dark:text-[#F4F4F5]">
              Optional Seller Add-ons
            </h3>
            <span className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              Paid promotion never changes organic search ranking
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ADD_ON_SERVICES.map((addon) => (
              <div
                key={addon.id}
                className="rounded-2xl bg-[#F5F5F7] p-3.5 dark:bg-[#1D1D24]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                    {addon.name}
                  </p>
                  <span className="text-[10px] font-semibold text-[#059669] dark:text-[#34D399]">
                    {addon.disclosureLabel}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                  {addon.description}
                </p>
                <p className="mt-2 font-money text-[10px] font-medium tabular-nums text-[#71717A]">
                  {addon.pricingModelLabel} · Requires billing provider
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plan Change Confirmation Dialog */}
      {pendingTargetTier && pendingQuote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm membership change"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="animate-vylo-modal w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#16161B]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#059669] dark:text-[#34D399]">
                  {isPendingDowngrade ? 'Downgrade membership' : 'Upgrade membership'}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#111115] dark:text-[#F4F4F5]">
                  Switch to {MEMBERSHIP_PLANS[pendingTargetTier].name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingTargetTier(null)}
                aria-label="Close dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F0F1F4] text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-[#F5F5F7] p-4 text-xs dark:bg-[#1D1D24]">
              <div className="flex items-center justify-between">
                <span className="text-[#52525B] dark:text-[#A1A1AA]">Subtotal</span>
                <span className="font-money font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                  {pendingQuote.formattedSubtotal} /{' '}
                  {subscription.billingInterval === 'annual' ? 'year' : 'month'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#52525B] dark:text-[#A1A1AA]">
                  {pendingQuote.taxLabel}
                </span>
                <span className="font-money tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                  {pendingQuote.formattedTax}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5 font-semibold text-[#111115] dark:text-[#F4F4F5]">
                <span>Estimated total</span>
                <span className="font-money tabular-nums text-[#059669] dark:text-[#34D399]">
                  {pendingQuote.formattedTotal}
                </span>
              </div>
            </div>

            {pendingDowngradePolicy?.exceedsTargetLimit && (
              <div className="mt-3 space-y-1.5 rounded-2xl bg-[#D97706]/12 p-3.5 text-xs text-[#92400E] dark:bg-[#F59E0B]/15 dark:text-[#FDE68A]">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{pendingDowngradePolicy.summary}</span>
                </div>
                <ul className="space-y-1 pl-6 list-disc text-[11px]">
                  {pendingDowngradePolicy.recommendedActions.map((action) => (
                    <li key={action}>{action}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
              {pendingTargetTier === 'free'
                ? pendingQuote.cancellationTerms
                : `No card will be charged until ${PAYMENT_PROVIDERS[subscription.providerId].displayName} webhooks are configured. You can test ${MEMBERSHIP_PLANS[pendingTargetTier].name} entitlements immediately.`}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingTargetTier(null)}
                className="btn-tactile min-h-[42px] rounded-full bg-[#F0F1F4] px-4 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPlanChange()}
                className="btn-tactile min-h-[42px] rounded-full bg-[#10B981] px-5 py-2 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
              >
                Confirm switch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
