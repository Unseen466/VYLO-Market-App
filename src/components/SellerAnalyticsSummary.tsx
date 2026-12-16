import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatListingPrice } from '../data/marketplace';
import { getRootCategory } from '../features/categories';
import type { InboxThread, OrderRecord, Product, ThemeMode } from '../types';

export type StudioTimeframe = '7d' | '30d' | 'all';

interface SellerAnalyticsSummaryProps {
  products: Product[];
  orders: OrderRecord[];
  inboxThreads: InboxThread[];
  timeframe: StudioTimeframe;
  theme: ThemeMode;
  onEditListing: (product: Product) => void;
}

type ChartView = 'sales' | 'orders' | 'categories';

interface TimeSeriesDatum {
  label: string;
  rangeLabel: string;
  sales: number;
  previousSales: number;
  ordersCount: number;
  unitsSold: number;
}

interface CategoryDatum {
  category: string;
  sales: number;
  units: number;
  stockValue: number;
}

const CHART_SHADES = ['#10B981', '#34D399', '#A1A1AA', '#71717A', '#52525B', '#3F3F46'];

function formatShortDate(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function startOfDayMs(date: Date): number {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime();
}

interface SalesTooltipProps {
  active?: boolean;
  view: ChartView;
  showComparison: boolean;
  payload?: Array<{
    payload: TimeSeriesDatum;
  }>;
}

function ShopifySeriesTooltip({ active, payload, view, showComparison }: SalesTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div className="rounded-xl bg-white px-3.5 py-2.5 shadow-lg dark:bg-[#22222A] dark:shadow-xl">
      <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">{datum.rangeLabel}</p>
      <div className="mt-1.5 space-y-1 text-xs tabular-nums">
        {view === 'sales' ? (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-[#52525B] dark:text-[#A1A1AA]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                Sales
              </span>
              <span className="font-money font-semibold text-[#059669] dark:text-[#34D399]">
                ${datum.sales.toLocaleString()}
              </span>
            </div>
            {showComparison && (
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-[#52525B] dark:text-[#A1A1AA]">
                  <span className="h-0.5 w-2.5 bg-[#71717A]" />
                  Previous
                </span>
                <span className="font-money font-medium text-[#3F3F46] dark:text-[#D4D4D8]">
                  ${datum.previousSales.toLocaleString()}
                </span>
              </div>
            )}
            <p className="pt-0.5 font-money text-[11px] tabular-nums text-[#71717A]">
              {datum.ordersCount} {datum.ordersCount === 1 ? 'order' : 'orders'} · {datum.unitsSold}{' '}
              sold
            </p>
          </>
        ) : (
          <>
            <p className="font-money font-semibold text-[#059669] dark:text-[#34D399]">
              {datum.ordersCount} {datum.ordersCount === 1 ? 'order' : 'orders'}
            </p>
            <p className="font-money text-[#3F3F46] dark:text-[#D4D4D8]">{datum.unitsSold} units sold</p>
            <p className="text-[#52525B] dark:text-[#A1A1AA]">
              <span className="font-money font-medium">${datum.sales.toLocaleString()}</span> revenue
            </p>
          </>
        )}
      </div>
    </div>
  );
}

interface CategoryTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: CategoryDatum;
  }>;
}

function CategoryBreakdownTooltip({ active, payload }: CategoryTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div className="rounded-xl bg-white px-3.5 py-2.5 shadow-lg dark:bg-[#22222A] dark:shadow-xl">
      <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">{datum.category}</p>
      <div className="mt-1 space-y-0.5 text-xs tabular-nums">
        <p className="font-money font-semibold text-[#059669] dark:text-[#34D399]">
          ${datum.sales.toLocaleString()} sales
        </p>
        <p className="font-money text-[#52525B] dark:text-[#A1A1AA]">{datum.units} units in stock</p>
      </div>
    </div>
  );
}

export function SellerAnalyticsSummary({
  products,
  orders,
  inboxThreads,
  timeframe,
  theme,
  onEditListing,
}: SellerAnalyticsSummaryProps) {
  const [chartView, setChartView] = useState<ChartView>('sales');
  const isLight = theme === 'light';
  const gridStroke = isLight ? 'rgba(17,17,21,0.08)' : 'rgba(255,255,255,0.06)';
  const axisTickColor = isLight ? '#52525B' : '#A1A1AA';
  const categoryLabelColor = isLight ? '#27272A' : '#E4E4E7';
  const cursorFill = isLight ? 'rgba(17,17,21,0.04)' : 'rgba(255,255,255,0.04)';

  const { seriesData, totalSales, previousTotalSales, totalOrdersCount, totalUnitsSold } =
    useMemo(() => {
      const todayMs = startOfDayMs(new Date());
      const dayMs = 24 * 60 * 60 * 1000;

      const parsedOrders = orders.map((order) => ({
        order,
        dayMs: startOfDayMs(new Date(order.createdAt)),
        units: order.items.reduce((sum, item) => sum + item.quantity, 0),
      }));

      let bucketCount = 7;
      let bucketDays = 1;
      if (timeframe === '30d') {
        bucketCount = 10;
        bucketDays = 3;
      } else if (timeframe === 'all') {
        bucketCount = 8;
        bucketDays = 7;
      }

      const totalWindowDays = bucketCount * bucketDays;
      const currentStartMs = todayMs - (totalWindowDays - 1) * dayMs;
      const prevStartMs = currentStartMs - totalWindowDays * dayMs;

      const points: TimeSeriesDatum[] = [];
      let sumSales = 0;
      let sumPrevSales = 0;
      let sumOrders = 0;
      let sumUnits = 0;

      for (let i = 0; i < bucketCount; i++) {
        const bStart = currentStartMs + i * bucketDays * dayMs;
        const bEnd = bStart + bucketDays * dayMs;
        const pStart = prevStartMs + i * bucketDays * dayMs;
        const pEnd = pStart + bucketDays * dayMs;

        let bucketSales = 0;
        let bucketPrevSales = 0;
        let bucketOrders = 0;
        let bucketUnits = 0;

        for (const entry of parsedOrders) {
          if (entry.dayMs >= bStart && entry.dayMs < bEnd) {
            bucketSales += entry.order.total;
            bucketOrders += 1;
            bucketUnits += entry.units;
          } else if (timeframe !== 'all' && entry.dayMs >= pStart && entry.dayMs < pEnd) {
            bucketPrevSales += entry.order.total;
          }
        }

        sumSales += bucketSales;
        sumPrevSales += bucketPrevSales;
        sumOrders += bucketOrders;
        sumUnits += bucketUnits;

        const startDate = new Date(bStart);
        const endDate = new Date(bEnd - dayMs);
        const label = formatShortDate(endDate);
        const rangeLabel =
          bucketDays === 1
            ? label
            : `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;

        points.push({
          label,
          rangeLabel,
          sales: bucketSales,
          previousSales: bucketPrevSales,
          ordersCount: bucketOrders,
          unitsSold: bucketUnits,
        });
      }

      if (timeframe === 'all') {
        // Ensure all-time totals include any older orders outside the 56-day chart span
        sumSales = parsedOrders.reduce((s, e) => s + e.order.total, 0);
        sumOrders = parsedOrders.length;
        sumUnits = parsedOrders.reduce((s, e) => s + e.units, 0);
      }

      return {
        seriesData: points,
        totalSales: sumSales,
        previousTotalSales: sumPrevSales,
        totalOrdersCount: sumOrders,
        totalUnitsSold: sumUnits,
      };
    }, [orders, timeframe]);

  const growthDeltaPct = useMemo(() => {
    if (timeframe === 'all' || previousTotalSales <= 0) return null;
    return Math.round(((totalSales - previousTotalSales) / previousTotalSales) * 1000) / 10;
  }, [timeframe, totalSales, previousTotalSales]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, CategoryDatum>();
    const productById = new Map(products.map((p) => [p.id, p]));

    for (const product of products) {
      const rootLabel = getRootCategory(product.categoryId)?.label ?? product.category;
      const existing = map.get(rootLabel) ?? {
        category: rootLabel,
        sales: 0,
        units: 0,
        stockValue: 0,
      };
      existing.units += Math.max(0, product.stock);
      existing.stockValue += product.price * Math.max(0, product.stock);
      map.set(rootLabel, existing);
    }

    const cutoffMs =
      timeframe === 'all'
        ? 0
        : startOfDayMs(new Date()) - ((timeframe === '7d' ? 7 : 30) - 1) * 24 * 60 * 60 * 1000;

    for (const order of orders) {
      const ts = startOfDayMs(new Date(order.createdAt));
      if (timeframe !== 'all' && ts < cutoffMs) continue;
      for (const item of order.items) {
        const prod = productById.get(item.productId);
        const rootLabel = (prod ? getRootCategory(prod.categoryId)?.label : undefined) ?? 'Other';
        const existing = map.get(rootLabel) ?? {
          category: rootLabel,
          sales: 0,
          units: 0,
          stockValue: 0,
        };
        existing.sales += item.unitPrice * item.quantity;
        map.set(rootLabel, existing);
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.sales - a.sales || b.stockValue - a.stockValue)
      .slice(0, 6);
  }, [products, orders, timeframe]);

  const topListings = useMemo(() => {
    const soldCounts = new Map<string, number>();
    for (const order of orders) {
      for (const item of order.items) {
        soldCounts.set(item.productId, (soldCounts.get(item.productId) ?? 0) + item.quantity);
      }
    }
    const inquiryCounts = new Map<string, number>();
    for (const thread of inboxThreads) {
      inquiryCounts.set(thread.productId, (inquiryCounts.get(thread.productId) ?? 0) + 1);
    }

    return [...products]
      .sort((a, b) => {
        const scoreA = (soldCounts.get(a.id) ?? 0) * 250 + a.likes + (inquiryCounts.get(a.id) ?? 0) * 60;
        const scoreB = (soldCounts.get(b.id) ?? 0) * 250 + b.likes + (inquiryCounts.get(b.id) ?? 0) * 60;
        return scoreB - scoreA;
      })
      .slice(0, 5)
      .map((product) => ({
        product,
        soldUnits: soldCounts.get(product.id) ?? 0,
        inquiries: inquiryCounts.get(product.id) ?? 0,
      }));
  }, [products, orders, inboxThreads]);

  const showComparison = timeframe !== 'all';
  const timeframeLabel =
    timeframe === '7d' ? 'Last 7 days' : timeframe === '30d' ? 'Last 30 days' : 'All time';

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      <div className="min-w-0 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:col-span-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
              {chartView === 'sales'
                ? 'Total sales over time'
                : chartView === 'orders'
                  ? 'Orders over time'
                  : 'Sales by category'}
            </h2>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <span className="font-money text-2xl font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                {chartView === 'orders'
                  ? totalOrdersCount.toLocaleString()
                  : `$${totalSales.toLocaleString()}`}
              </span>
              {chartView === 'sales' && growthDeltaPct !== null && (
                <span
                  className={`font-money text-xs font-medium tabular-nums ${
                    growthDeltaPct >= 0
                      ? 'text-[#059669] dark:text-[#34D399]'
                      : 'text-[#DC2626] dark:text-[#F87171]'
                  }`}
                >
                  {growthDeltaPct >= 0 ? `+${growthDeltaPct}%` : `${growthDeltaPct}%`} vs prior{' '}
                  {timeframe}
                </span>
              )}
              {(chartView !== 'sales' || growthDeltaPct === null) && (
                <span className="font-money text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                  {chartView === 'orders'
                    ? `${totalUnitsSold.toLocaleString()} units sold · ${timeframeLabel}`
                    : `${totalOrdersCount} orders · ${timeframeLabel}`}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center self-start rounded-full bg-[#ECEEF2] p-1 dark:bg-[#1D1D23]">
            {(
              [
                { id: 'sales', label: 'Sales' },
                { id: 'orders', label: 'Orders' },
                { id: 'categories', label: 'Categories' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChartView(tab.id)}
                className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-all duration-150 ${
                  chartView === tab.id
                    ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                    : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {chartView === 'sales' && (
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full bg-[#10B981]" />
              <span>{timeframeLabel}</span>
            </span>
            {showComparison && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 bg-[#71717A] opacity-75" />
                <span>Previous period</span>
              </span>
            )}
          </div>
        )}

        {chartView === 'sales' ? (
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={seriesData}
                margin={{ top: 10, right: 12, left: -8, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="vyloSalesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={isLight ? 0.22 : 0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-money)' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-money)' }}
                  tickFormatter={(value: number) =>
                    value >= 1000 ? `$${(value / 1000).toFixed(1).replace(/\.0$/, '')}k` : `$${value}`
                  }
                />
                <Tooltip
                  content={
                    <ShopifySeriesTooltip view="sales" showComparison={showComparison} />
                  }
                />
                {showComparison && (
                  <Area
                    type="monotone"
                    dataKey="previousSales"
                    stroke="#71717A"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="none"
                    dot={false}
                    activeDot={{ r: 3.5, fill: '#71717A', strokeWidth: 0 }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#10B981"
                  strokeWidth={2.25}
                  fill="url(#vyloSalesGradient)"
                  activeDot={{ r: 4.5, fill: '#10B981', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : chartView === 'orders' ? (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={seriesData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-money)' }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-money)' }}
                />
                <Tooltip
                  content={
                    <ShopifySeriesTooltip view="orders" showComparison={false} />
                  }
                  cursor={{ fill: cursorFill }}
                />
                <Bar dataKey="ordersCount" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryBreakdown}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-money)' }}
                  tickFormatter={(value: number) =>
                    value >= 1000 ? `$${(value / 1000).toFixed(1).replace(/\.0$/, '')}k` : `$${value}`
                  }
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  width={102}
                  tick={{ fill: categoryLabelColor, fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip
                  content={<CategoryBreakdownTooltip />}
                  cursor={{ fill: cursorFill }}
                />
                <Bar dataKey="sales" radius={[0, 6, 6, 0]} barSize={18}>
                  {categoryBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.category}
                      fill={CHART_SHADES[idx % CHART_SHADES.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="min-w-0 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:col-span-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
            Top Listings
          </h2>
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">By units sold &amp; saves</span>
        </div>

        <div className="mt-4 divide-y divide-black/[0.06] dark:divide-white/[0.05]">
          {topListings.map(({ product, soldUnits, inquiries }) => {
            const thumbSrc =
              product.images?.[0]?.thumbnailUrl || product.images?.[0]?.url || product.image;
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => onEditListing(product)}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-1.5 py-2.5 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03] cursor-pointer"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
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
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[#111115] dark:text-[#F4F4F5]">
                      {product.title}
                    </p>
                    <p className="mt-0.5 truncate font-money text-[11px] tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                      {soldUnits} sold · {product.likes} saves
                      {inquiries > 0 ? ` · ${inquiries} chat${inquiries === 1 ? '' : 's'}` : ''}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 font-money text-xs font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                  {formatListingPrice(product.price, product.currency, product.attributes?.listingMode)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
