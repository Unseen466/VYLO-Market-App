import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  CreditCard,
  Download,
  Lock,
  Minus,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatListingPrice, isCustomUserListing } from '../data/marketplace';
import { getCategoryById } from '../features/categories';
import {
  canCreateActiveListing,
  getActiveListingCount,
  getEntitlementsForPlan,
  getPlanDefinition,
  type BillingInterval,
  type IntlCurrencyCode,
  type MembershipTierId,
  type PaymentProviderId,
  type SellerSubscriptionRecord,
} from '../features/membership';
import type { InboxThread, OrderRecord, Product, Seller, ThemeMode } from '../types';
import { MembershipBillingPanel } from './MembershipBillingPanel';
import { SellerAnalyticsSummary, type StudioTimeframe } from './SellerAnalyticsSummary';

type StudioSectionTab = 'overview' | 'billing';

interface SellerStudioViewProps {
  products: Product[];
  sellers: Seller[];
  orders: OrderRecord[];
  inboxThreads: InboxThread[];
  theme: ThemeMode;
  subscription: SellerSubscriptionRecord;
  initialSection?: StudioSectionTab;
  onChangePlan: (
    nextTierId: MembershipTierId,
    options?: { billingInterval?: BillingInterval }
  ) => void;
  onChangeBillingInterval: (interval: BillingInterval) => void;
  onChangeRegionBilling: (patch: {
    countryCode?: string;
    currency?: IntlCurrencyCode;
    providerId?: PaymentProviderId;
  }) => void;
  onToggleCancelAtPeriodEnd: () => void;
  onOpenCreateListing: () => void;
  onOpenProfile: () => void;
  onEditListing: (product: Product) => void;
  onDuplicateListing?: (product: Product) => void;
  onBulkUpdateListingStatus?: (productIds: string[], status: 'active' | 'draft') => void;
  onImportCsvListings?: (rows: Array<{ title: string; price: number; stock: number; categoryId: string }>) => void;
  onAdjustStock: (productId: string, delta: number) => void;
  onDeleteCustomListing: (productId: string) => void;
}

export function SellerStudioView({
  products,
  orders,
  inboxThreads,
  theme,
  subscription,
  initialSection = 'overview',
  onChangePlan,
  onChangeBillingInterval,
  onChangeRegionBilling,
  onToggleCancelAtPeriodEnd,
  onOpenCreateListing,
  onOpenProfile,
  onEditListing,
  onDuplicateListing,
  onBulkUpdateListingStatus,
  onImportCsvListings,
  onAdjustStock,
  onDeleteCustomListing,
}: SellerStudioViewProps) {
  const [studioSection, setStudioSection] = useState<StudioSectionTab>(initialSection);

  useEffect(() => {
    setStudioSection(initialSection);
  }, [initialSection]);
  const [timeframe, setTimeframe] = useState<StudioTimeframe>('30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [studioNotice, setStudioNotice] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const currentPlan = getPlanDefinition(subscription.tierId);
  const entitlements = getEntitlementsForPlan(subscription.tierId);
  const activeListingsCount = useMemo(() => getActiveListingCount(products), [products]);
  const capacity = useMemo(
    () => canCreateActiveListing(subscription.tierId, activeListingsCount),
    [subscription.tierId, activeListingsCount]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const cat = getCategoryById(p.categoryId)?.label ?? p.category;
      return (
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery]);

  const ordersInRange = useMemo(() => {
    if (timeframe === 'all') return orders;
    const days = timeframe === '7d' ? 7 : 30;
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (days - 1));
    const cutoffMs = cutoff.getTime();
    return orders.filter((o) => {
      const ts = new Date(o.createdAt).getTime();
      return Number.isNaN(ts) || ts >= cutoffMs;
    });
  }, [orders, timeframe]);

  const totalSales = useMemo(
    () => ordersInRange.reduce((sum, o) => sum + o.total, 0),
    [ordersInRange]
  );

  const avgOrderValue = useMemo(() => {
    if (ordersInRange.length === 0) return 0;
    return Math.round(totalSales / ordersInRange.length);
  }, [totalSales, ordersInRange.length]);

  const unitsSoldInRange = useMemo(
    () =>
      ordersInRange.reduce(
        (sum, o) => sum + o.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0
      ),
    [ordersInRange]
  );

  const soldOutListingsCount = useMemo(
    () => products.filter((p) => p.listingStatus === 'sold' || p.stock === 0).length,
    [products]
  );

  const totalInventoryValue = useMemo(
    () => products.reduce((sum, p) => sum + p.price * Math.max(0, p.stock), 0),
    [products]
  );
  const totalInventoryUnits = useMemo(
    () => products.reduce((sum, p) => sum + Math.max(0, p.stock), 0),
    [products]
  );
  const oneTimeListingsCount = useMemo(
    () => products.filter((p) => p.isOneTimeSale).length,
    [products]
  );

  const timeframeLabel =
    timeframe === '7d' ? 'Last 7 days' : timeframe === '30d' ? 'Last 30 days' : 'All time';

  const handleExportCsv = () => {
    if (!entitlements.csvExport) {
      setStudioNotice('CSV inventory export is included on VYLO Plus and Business.');
      setStudioSection('billing');
      return;
    }
    const header = ['SKU', 'Title', 'Category', 'Price', 'Currency', 'Stock', 'Status'];
    const lines = products.map((p) =>
      [
        p.sku,
        `"${p.title.replace(/"/g, '""')}"`,
        `"${(getCategoryById(p.categoryId)?.label ?? p.category).replace(/"/g, '""')}"`,
        String(p.price),
        p.currency,
        String(p.stock),
        p.listingStatus,
      ].join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vylo-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setStudioNotice('Inventory CSV exported.');
  };

  const handleImportCsvFile = async (file: File | undefined) => {
    if (!file) return;
    if (!entitlements.csvImport) {
      setStudioNotice('CSV product import is included on VYLO Business.');
      setStudioSection('billing');
      return;
    }
    try {
      const text = await file.text();
      const rows = text
        .split(/\r?\n/)
        .map((r) => r.trim())
        .filter(Boolean);
      const parsed: Array<{ title: string; price: number; stock: number; categoryId: string }> = [];
      for (let i = 1; i < rows.length; i++) {
        const cols = rows[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        if (!cols[0]) continue;
        parsed.push({
          title: cols[0],
          price: Math.max(0, Number(cols[1]) || 0),
          stock: Math.max(1, Number(cols[2]) || 1),
          categoryId: cols[3] || 'other_misc',
        });
      }
      if (parsed.length > 0 && onImportCsvListings) {
        onImportCsvListings(parsed);
        setStudioNotice(`Imported ${parsed.length} listings from CSV.`);
      } else {
        setStudioNotice('No valid product rows found in CSV (expected header: title,price,stock,categoryId).');
      }
    } catch {
      setStudioNotice('Could not read CSV file.');
    }
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <section className="space-y-6 pt-2 sm:pt-4">
      <div className="flex flex-col justify-between gap-4 pb-1 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] sm:text-3xl">
            Seller Studio
          </h1>

          <div className="inline-flex rounded-full bg-[#ECEEF2] p-1 dark:bg-[#16161B]">
            <button
              type="button"
              onClick={() => setStudioSection('overview')}
              className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                studioSection === 'overview'
                  ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                  : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setStudioSection('billing')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                studioSection === 'billing'
                  ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                  : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Plans &amp; Billing</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {studioSection === 'overview' && (
            <div className="flex items-center rounded-full bg-[#ECEEF2] p-1 dark:bg-[#16161B]">
              {(
                [
                  { id: '7d', label: '7d' },
                  { id: '30d', label: '30d' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeframe(opt.id)}
                  className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                    timeframe === opt.id
                      ? 'bg-white font-semibold text-[#111115] shadow-xs dark:bg-[#22222A] dark:text-[#F4F4F5] dark:shadow-none'
                      : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Seller profile & settings"
            className="btn-tactile inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#111115] shadow-[0_1px_2px_rgba(17,17,21,0.04)] cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none dark:hover:bg-[#22222A]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateListing}
            className="btn-tactile group/create inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2 text-xs font-semibold text-[#042F2E] whitespace-nowrap cursor-pointer hover:bg-[#34D399]"
          >
            <Plus
              className="h-4 w-4 transition-transform duration-200 group-hover/create:rotate-90"
              aria-hidden="true"
            />
            <span>Create Listing</span>
          </button>
        </div>
      </div>

      {/* Subtle Membership & Listing Capacity Indicator */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:flex-row sm:items-center sm:px-5">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-display font-bold tracking-wide text-[#111115] dark:text-[#F4F4F5]">
              {currentPlan.name.toUpperCase()}
            </span>
            <span className="font-money tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
              {capacity.limit === null
                ? `${capacity.currentCount} active listings`
                : `${capacity.currentCount} / ${capacity.limit} active listings`}
            </span>
            {capacity.isAtOrOverLimit && (
              <span className="font-medium text-[#DC2626] dark:text-[#F87171]">
                Limit reached
              </span>
            )}
            {!capacity.isAtOrOverLimit && capacity.isNearLimit && (
              <span className="font-medium text-[#D97706] dark:text-[#FBBF24]">
                {capacity.remaining} remaining
              </span>
            )}
          </div>
          {capacity.limit !== null && (
            <div className="h-1.5 max-w-md overflow-hidden rounded-full bg-[#ECEEF2] dark:bg-[#22222A]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  capacity.isAtOrOverLimit
                    ? 'bg-[#DC2626]'
                    : capacity.isNearLimit
                      ? 'bg-[#D97706]'
                      : 'bg-[#10B981]'
                }`}
                style={{ width: `${Math.max(capacity.currentCount > 0 ? 4 : 0, capacity.usagePercent)}%` }}
              />
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setStudioSection('billing')}
            className={`btn-tactile min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              capacity.isAtOrOverLimit || capacity.isNearLimit
                ? 'bg-[#10B981] text-[#042F2E] hover:bg-[#34D399]'
                : 'bg-[#F0F1F4] text-[#111115] hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]'
            }`}
          >
            {capacity.isAtOrOverLimit || capacity.isNearLimit ? 'Upgrade plan' : 'Manage plan'}
          </button>
        </div>
      </div>

      {studioNotice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#10B981]/12 px-4 py-2.5 text-xs font-medium text-[#042F2E] dark:bg-[#10B981]/15 dark:text-[#D1FAE5]">
          <span>{studioNotice}</span>
          <button
            type="button"
            onClick={() => setStudioNotice(null)}
            className="text-xs underline underline-offset-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {studioSection === 'billing' ? (
        <MembershipBillingPanel
          subscription={subscription}
          activeListingsCount={activeListingsCount}
          onChangePlan={onChangePlan}
          onChangeInterval={onChangeBillingInterval}
          onChangeRegionBilling={onChangeRegionBilling}
          onToggleCancelAtPeriodEnd={onToggleCancelAtPeriodEnd}
        />
      ) : (
        <>

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-5">
          <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">Total Sales</p>
          <p className="mt-2 font-money text-2xl font-semibold tabular-nums text-[#059669] dark:text-[#34D399]">
            ${totalSales.toLocaleString()}
          </p>
          <p className="mt-1 truncate text-[11px] text-[#71717A]">
            {ordersInRange.length} {ordersInRange.length === 1 ? 'order' : 'orders'} · Avg{' '}
            <span className="font-money font-medium tabular-nums">
              ${avgOrderValue.toLocaleString()}
            </span>
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-5">
          <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">Sold</p>
          <p className="mt-2 font-money text-2xl font-medium tabular-nums text-[#111115] dark:text-[#F4F4F5]">
            {unitsSoldInRange.toLocaleString()}
          </p>
          <p className="mt-1 truncate text-[11px] text-[#71717A]">
            {timeframeLabel}
            {soldOutListingsCount > 0 ? ` · ${soldOutListingsCount} sold out` : ' · units'}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-5">
          <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">Inventory</p>
          <p className="mt-2 font-money text-2xl font-medium tabular-nums text-[#111115] dark:text-[#F4F4F5]">
            {totalInventoryUnits.toLocaleString()}
          </p>
          <p className="mt-1 truncate text-[11px] text-[#71717A]">
            <span className="font-money font-medium tabular-nums">
              ${totalInventoryValue.toLocaleString()}
            </span>{' '}
            stock value
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-5">
          <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">Listings Count</p>
          <p className="mt-2 font-money text-2xl font-medium tabular-nums text-[#111115] dark:text-[#F4F4F5]">
            {products.length}
          </p>
          <p className="mt-1 truncate text-[11px] text-[#71717A]">
            {activeListingsCount} active
            {oneTimeListingsCount > 0 ? ` · ${oneTimeListingsCount} one-time` : ''}
          </p>
        </div>
      </div>

      <SellerAnalyticsSummary
        products={products}
        orders={orders}
        inboxThreads={inboxThreads}
        timeframe={timeframe}
        theme={theme}
        onEditListing={onEditListing}
      />

      <div className="min-w-0 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
        <div className="flex flex-col justify-between gap-3 pb-3 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
              Listings
            </h2>
            <span className="font-money text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
              {filteredProducts.length}
            </span>
            {entitlements.staffAccountsLimit !== 1 && (
              <span className="text-[11px] font-medium text-[#059669] dark:text-[#34D399]">
                · Up to {entitlements.staffAccountsLimit ?? 'unlimited'} staff seats
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                void handleImportCsvFile(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
            />

            <button
              type="button"
              onClick={handleExportCsv}
              className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1D1D23] dark:text-[#F4F4F5] dark:hover:bg-[#25252E]"
            >
              {!entitlements.csvExport && <Lock className="h-3 w-3 text-[#71717A]" aria-hidden="true" />}
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!entitlements.csvImport) {
                  setStudioNotice('CSV product import is included on VYLO Business.');
                  setStudioSection('billing');
                  return;
                }
                csvInputRef.current?.click();
              }}
              className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1D1D23] dark:text-[#F4F4F5] dark:hover:bg-[#25252E]"
            >
              {!entitlements.csvImport && <Lock className="h-3 w-3 text-[#71717A]" aria-hidden="true" />}
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import CSV</span>
            </button>

            <div className="relative w-full min-w-0 sm:w-56">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search listings or SKU..."
                className="min-h-[38px] w-full min-w-0 rounded-full bg-[#F0F1F4] pr-4 pl-9 text-xs text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1D1D23] dark:text-[#F4F4F5] dark:focus:bg-[#24242D]"
              />
            </div>
          </div>
        </div>

        {entitlements.bulkEditing && selectedIds.length > 0 && onBulkUpdateListingStatus && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5F5F7] px-3.5 py-2.5 text-xs dark:bg-[#1D1D24]">
            <span className="font-money font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
              {selectedIds.length} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateListingStatus(selectedIds, 'active');
                  setSelectedIds([]);
                }}
                className="rounded-full bg-[#10B981] px-3 py-1 font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
              >
                Set Active
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateListingStatus(selectedIds, 'draft');
                  setSelectedIds([]);
                }}
                className="rounded-full bg-white px-3 py-1 font-medium text-[#111115] cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5]"
              >
                Move to Draft
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-[#52525B] cursor-pointer hover:text-[#111115] dark:text-[#A1A1AA]"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {filteredProducts.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#52525B] dark:text-[#A1A1AA]">
            No listings match your search.
          </div>
        ) : (
          <>
            <div className="mt-2 divide-y divide-black/[0.06] dark:divide-white/[0.05] md:hidden">
              {filteredProducts.map((product) => {
                const isCustom = isCustomUserListing(product.id);
                const catLabel = getCategoryById(product.categoryId)?.label ?? product.category;
                const thumbSrc =
                  product.images?.[0]?.thumbnailUrl || product.images?.[0]?.url || product.image;
                const stockLabel =
                  product.listingStatus === 'draft'
                    ? 'Draft'
                    : product.stock > 0
                      ? `${product.stock} in stock`
                      : 'Out of stock';
                return (
                  <div
                    key={product.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="aspect-[3/4] w-10 shrink-0 overflow-hidden rounded-xl bg-[#ECEEF2] dark:bg-[#222229]">
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#111115] dark:text-[#F4F4F5]">
                          {product.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#52525B] dark:text-[#A1A1AA]">
                          <span className="font-money font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                            {formatListingPrice(product.price, product.currency, product.attributes?.listingMode)}
                          </span>{' '}
                          · {stockLabel}{product.isOneTimeSale ? ' · One-time' : ''} · {catLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 sm:shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${product.title}`}
                        onClick={() => onEditListing(product)}
                        className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {onDuplicateListing && (
                        <button
                          type="button"
                          aria-label={`Duplicate ${product.title}`}
                          onClick={() => {
                            if (!entitlements.listingDuplication) {
                              setStudioNotice('Listing duplication is included on VYLO Plus and Business.');
                              setStudioSection('billing');
                              return;
                            }
                            onDuplicateListing(product);
                          }}
                          className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Decrease stock of ${product.title}`}
                        onClick={() => onAdjustStock(product.id, -1)}
                        className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Increase stock of ${product.title}`}
                        onClick={() => onAdjustStock(product.id, 1)}
                        className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          aria-label={`Delete ${product.title}`}
                          onClick={() => onDeleteCustomListing(product.id)}
                          className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full text-[#71717A] cursor-pointer hover:text-[#DC2626] dark:hover:text-[#F87171]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-2 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs font-semibold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                    {entitlements.bulkEditing && (
                      <th className="py-3 pr-2 w-8">
                        <input
                          type="checkbox"
                          aria-label="Select all visible listings"
                          checked={
                            filteredProducts.length > 0 &&
                            filteredProducts.every((p) => selectedIds.includes(p.id))
                          }
                          onChange={(e) =>
                            setSelectedIds(
                              e.target.checked ? filteredProducts.map((p) => p.id) : []
                            )
                          }
                          className="h-3.5 w-3.5 accent-[#10B981]"
                        />
                      </th>
                    )}
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4 text-right">Price</th>
                    <th className="py-3 pr-4 text-right">Inventory</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.04]">
                  {filteredProducts.map((product) => {
                    const isCustom = isCustomUserListing(product.id);
                    const catLabel = getCategoryById(product.categoryId)?.label ?? product.category;
                    const thumbSrc =
                      product.images?.[0]?.thumbnailUrl || product.images?.[0]?.url || product.image;
                    const isDraft = product.listingStatus === 'draft';
                    const inStock = !isDraft && product.stock > 0 && product.listingStatus !== 'sold';

                    return (
                      <tr key={product.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                        {entitlements.bulkEditing && (
                          <td className="py-3 pr-2">
                            <input
                              type="checkbox"
                              aria-label={`Select ${product.title}`}
                              checked={selectedIds.includes(product.id)}
                              onChange={() => toggleSelectId(product.id)}
                              className="h-3.5 w-3.5 accent-[#10B981]"
                            />
                          </td>
                        )}
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="aspect-[3/4] w-9 shrink-0 overflow-hidden rounded-lg bg-[#ECEEF2] dark:bg-[#222229]">
                              {thumbSrc ? (
                                <img
                                  src={thumbSrc}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : null}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#111115] dark:text-[#F4F4F5]">
                                {product.title}
                              </p>
                              <p className="font-money text-xs tabular-nums text-[#71717A]">{product.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          <span
                            className={
                              inStock
                                ? 'font-medium text-[#059669] dark:text-[#34D399]'
                                : 'text-[#52525B] dark:text-[#A1A1AA]'
                            }
                          >
                            {isDraft ? 'Draft' : inStock ? 'Active' : 'Sold out'}
                          </span>
                          {product.isOneTimeSale && (
                            <span className="ml-1.5 text-[#52525B] dark:text-[#A1A1AA]">
                              · One-time
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#3F3F46] dark:text-[#D4D4D8]">
                          {catLabel}
                        </td>
                        <td className="py-3 pr-4 text-right font-money font-medium tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                          {formatListingPrice(
                            product.price,
                            product.currency,
                            product.attributes?.listingMode
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right font-money tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                          {product.stock}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Edit ${product.title}`}
                              onClick={() => onEditListing(product)}
                              className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[#ECEEF2] px-3 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            {onDuplicateListing && (
                              <button
                                type="button"
                                aria-label={`Duplicate ${product.title}`}
                                title={
                                  entitlements.listingDuplication
                                    ? 'Duplicate listing'
                                    : 'Included on VYLO Plus'
                                }
                                onClick={() => {
                                  if (!entitlements.listingDuplication) {
                                    setStudioNotice('Listing duplication is included on VYLO Plus and Business.');
                                    setStudioSection('billing');
                                    return;
                                  }
                                  onDuplicateListing(product);
                                }}
                                className="btn-tactile flex h-8 w-8 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                              >
                                <Copy className="h-3 w-3" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={`Decrease stock of ${product.title}`}
                              onClick={() => onAdjustStock(product.id, -1)}
                              className="btn-tactile flex h-8 w-8 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Increase stock of ${product.title}`}
                              onClick={() => onAdjustStock(product.id, 1)}
                              className="btn-tactile flex h-8 w-8 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            {isCustom && (
                              <button
                                type="button"
                                aria-label={`Delete ${product.title}`}
                                onClick={() => onDeleteCustomListing(product.id)}
                                className="btn-tactile flex h-8 w-8 items-center justify-center rounded-full text-[#71717A] cursor-pointer hover:text-[#DC2626] dark:hover:text-[#F87171]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
        </>
      )}
    </section>
  );
}
