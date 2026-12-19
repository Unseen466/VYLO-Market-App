import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Armchair,
  ArrowRight,
  ArrowUp,
  Car,
  ChevronDown,
  Footprints,
  Gem,
  Laptop,
  LayoutGrid,
  MapPin,
  Palette,
  Search,
  Shirt,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react';
import { formatListingPrice } from '../data/marketplace';
import {
  CategoryBreadcrumbs,
  getCategoryById,
  getChildren,
  isCategoryMatch,
  type ListingCondition,
} from '../features/categories';
import { expandSelectedInterestCategories } from '../features/onboarding';
import type { OnboardingState, Product, Seller } from '../types';
import { filterAndRankProducts, parseIntelligentQuery } from '../utils/intelligentSearch';
import { HeroScatteredCollage } from './HeroScatteredCollage';
import { ProductCard } from './ProductCard';

interface MarketplaceViewProps {
  products: Product[];
  sellers: Seller[];
  savedIds: string[];
  selectedCategoryId: string | null;
  onSelectCategoryId: (categoryId: string | null) => void;
  recentlyViewedIds: string[];
  historyPaused: boolean;
  onClearRecentHistory: () => void;
  onTogglePauseHistory: () => void;
  onToggleSave: (productId: string) => void;
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenCategoriesDirectory: () => void;
  interestCategoryIds?: string[];
  onboarding?: OnboardingState;
  onboardingBannerDismissed?: boolean;
  onOpenOnboarding?: () => void;
  onDismissOnboardingBanner?: () => void;
}

const QUICK_CATEGORIES = [
  { id: 'fashion_clothing', label: 'Fashion', Icon: Shirt },
  { id: 'shoes_footwear', label: 'Shoes', Icon: Footprints },
  { id: 'electronics', label: 'Electronics', Icon: Laptop },
  { id: 'home_furniture', label: 'Home', Icon: Armchair },
  { id: 'vehicles_automotive', label: 'Vehicles', Icon: Car },
  { id: 'collectibles_antiques', label: 'Collectibles', Icon: Gem },
  { id: 'sports_outdoors', label: 'Sports', Icon: Trophy },
  { id: 'art_handmade_crafts', label: 'Art', Icon: Palette },
] as const;

type FeedTab = 'all' | 'new' | 'used' | 'featured';

const PRICE_PRESETS: Array<{ label: string; min: string; max: string }> = [
  { label: 'Any Price', min: '', max: '' },
  { label: 'Free ($0)', min: '0', max: '0' },
  { label: 'Under $50', min: '', max: '50' },
  { label: 'Under $100', min: '', max: '100' },
  { label: '$100 – $300', min: '100', max: '300' },
  { label: '$300 – $1,000', min: '300', max: '1000' },
  { label: '$1,000+', min: '1000', max: '' },
];

const FEED_TABS: Array<{ id: FeedTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'used', label: 'Used' },
  { id: 'featured', label: 'Featured' },
];

export function MarketplaceView({
  products,
  sellers,
  savedIds,
  selectedCategoryId,
  onSelectCategoryId,
  recentlyViewedIds,
  historyPaused,
  onClearRecentHistory,
  onTogglePauseHistory,
  onToggleSave,
  onInspectProduct,
  onQuickAdd,
  onOpenCategoriesDirectory,
  interestCategoryIds = [],
  onboarding,
  onboardingBannerDismissed = false,
  onOpenOnboarding,
  onDismissOnboardingBanner,
}: MarketplaceViewProps) {
  const [query, setQuery] = useState('');
  const [feedTab, setFeedTab] = useState<FeedTab>('all');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [isPriceOpen, setIsPriceOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const pricePopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 360);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isPriceOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (pricePopoverRef.current && !pricePopoverRef.current.contains(event.target as Node)) {
        setIsPriceOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPriceOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPriceOpen]);

  const sellerMap = useMemo(() => new Map(sellers.map((s) => [s.id, s])), [sellers]);
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const parsedIntent = useMemo(() => parseIntelligentQuery(query), [query]);

  const cityOptions = useMemo(() => {
    const citySet = new Set<string>();
    sellers.forEach((s) => {
      if (s.city?.trim()) citySet.add(s.city.trim());
    });
    products.forEach((p) => {
      if (p.listingStatus && p.listingStatus !== 'active') return;
      const cityPart = p.origin.split(',')[0]?.trim();
      if (cityPart) citySet.add(cityPart);
    });
    return ['All', ...Array.from(citySet).sort((a, b) => a.localeCompare(b))];
  }, [sellers, products]);

  const activeCategoryNode = useMemo(
    () => (selectedCategoryId ? getCategoryById(selectedCategoryId) : undefined),
    [selectedCategoryId]
  );

  const activeChildCategories = useMemo(() => {
    if (!selectedCategoryId) return [];
    return getChildren(selectedCategoryId);
  }, [selectedCategoryId]);

  const expandedInterestIds = useMemo(
    () => expandSelectedInterestCategories(interestCategoryIds),
    [interestCategoryIds]
  );

  const prePriceProducts = useMemo(() => {
    let matched = filterAndRankProducts(products, sellers, parsedIntent, selectedCategoryId, {
      condition: 'All',
    });

    if (
      !query.trim() &&
      !selectedCategoryId &&
      feedTab === 'all' &&
      expandedInterestIds.length > 0
    ) {
      matched = [...matched].sort((a, b) => {
        const aMatch = expandedInterestIds.some((cid) => isCategoryMatch(a.categoryId, cid)) ? 1 : 0;
        const bMatch = expandedInterestIds.some((cid) => isCategoryMatch(b.categoryId, cid)) ? 1 : 0;
        return bMatch - aMatch;
      });
    }

    if (feedTab === 'new') {
      matched = matched.filter(
        (product) => product.condition === 'New' || product.condition === 'New with tags'
      );
    } else if (feedTab === 'used') {
      const usedConditions: ListingCondition[] = ['Like new', 'Good', 'Fair', 'Vintage'];
      matched = matched.filter((product) => usedConditions.includes(product.condition));
    } else if (feedTab === 'featured') {
      matched = matched
        .filter(
          (product) =>
            product.rating >= 4.9 ||
            product.statusTag === 'Limited Run' ||
            product.statusTag === 'New Drop'
        )
        .sort((a, b) => b.likes - a.likes);
    }

    if (selectedCity !== 'All') {
      matched = matched.filter((product) => {
        const sellerCity = sellerMap.get(product.sellerId)?.city ?? '';
        const originCity = product.origin.split(',')[0]?.trim() ?? '';
        return (
          sellerCity.toLowerCase() === selectedCity.toLowerCase() ||
          originCity.toLowerCase() === selectedCity.toLowerCase()
        );
      });
    }

    return matched;
  }, [
    products,
    sellers,
    sellerMap,
    parsedIntent,
    selectedCategoryId,
    feedTab,
    selectedCity,
    query,
    expandedInterestIds,
  ]);

  const parsedMin = minPrice !== '' ? Number(minPrice) : null;
  const parsedMax = maxPrice !== '' ? Number(maxPrice) : null;
  const isInvalidPriceRange =
    parsedMin !== null && parsedMax !== null && parsedMin > parsedMax;

  const displayedProducts = useMemo(() => {
    let matched = prePriceProducts;
    if (parsedMin !== null) {
      matched = matched.filter((product) => product.price >= parsedMin);
    }
    if (parsedMax !== null) {
      matched = matched.filter((product) => product.price <= parsedMax);
    }
    return matched;
  }, [prePriceProducts, parsedMin, parsedMax]);

  const priceInsights = useMemo(() => {
    if (prePriceProducts.length === 0) {
      return { min: 0, max: 0, median: 0, freeCount: 0 };
    }
    const sortedPrices = prePriceProducts.map((p) => p.price).sort((a, b) => a - b);
    const mid = Math.floor(sortedPrices.length / 2);
    const median =
      sortedPrices.length % 2 === 0
        ? Math.round((sortedPrices[mid - 1] + sortedPrices[mid]) / 2)
        : sortedPrices[mid];
    const freeCount = sortedPrices.filter((p) => p === 0).length;
    return {
      min: sortedPrices[0],
      max: sortedPrices[sortedPrices.length - 1],
      median,
      freeCount,
    };
  }, [prePriceProducts]);

  const priceTriggerLabel = useMemo(() => {
    if (parsedMin === 0 && parsedMax === 0) return 'Free ($0)';
    if (parsedMin !== null && parsedMax !== null) {
      return `$${parsedMin.toLocaleString()} – $${parsedMax.toLocaleString()}`;
    }
    if (parsedMin !== null) return `$${parsedMin.toLocaleString()}+`;
    if (parsedMax !== null) return `Under $${parsedMax.toLocaleString()}`;
    return 'Price';
  }, [parsedMin, parsedMax]);

  const hasPriceFilter = minPrice !== '' || maxPrice !== '';

  const recentProducts = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => productMap.get(id))
        .filter((p): p is Product => Boolean(p && (!p.listingStatus || p.listingStatus === 'active')))
        .slice(0, 4),
    [recentlyViewedIds, productMap]
  );

  const hasActiveFilters =
    Boolean(query.trim()) ||
    Boolean(selectedCategoryId) ||
    feedTab !== 'all' ||
    selectedCity !== 'All' ||
    hasPriceFilter;

  const scrollToCatalog = () => {
    const el = document.getElementById('trending-catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    scrollToCatalog();
  };

  const handleHeroShowcaseClick = (categoryId: string) => {
    onSelectCategoryId(categoryId);
    scrollToCatalog();
  };

  const sectionTitle = activeCategoryNode ? activeCategoryNode.label : 'For you';

  return (
    <div className="vylo-marketplace space-y-4 md:space-y-7">
      {/* Native Mobile Search & Swipeable Category Strip (replaces website hero on mobile) */}
      <div className="vylo-discovery-tools min-w-0 space-y-3 pt-1">
        <form onSubmit={handleSearchSubmit}>
          <label htmlFor="vylo-mobile-search" className="sr-only">
            Search VYLO pins, makers, or cities
          </label>
          <div className="flex min-w-0 items-center rounded-full bg-white p-1 shadow-[0_8px_24px_rgba(17,17,21,0.08)] dark:bg-[#16161B] dark:shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
            <Search className="ml-2 h-4 w-4 shrink-0 text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true" />
            <input
              id="vylo-mobile-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search VYLO..."
              className="min-h-[40px] min-w-0 flex-1 bg-transparent px-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:outline-none dark:text-[#F4F4F5]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Search"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-[#042F2E] cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>

        <div className="no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto py-0.5">
          <button
            type="button"
            aria-pressed={!selectedCategoryId}
            onClick={() => onSelectCategoryId(null)}
            className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
              !selectedCategoryId
                ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                : 'bg-white text-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#D4D4D8] dark:shadow-none dark:hover:bg-[#1E1E24]'
            }`}
          >
            All
          </button>
          {QUICK_CATEGORIES.map(({ id, label }) => {
            const active =
              selectedCategoryId === id ||
              Boolean(selectedCategoryId?.startsWith(id.split('_')[0] + '_'));
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCategoryId(selectedCategoryId === id ? null : id)}
                className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                    : 'bg-white text-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#D4D4D8] dark:shadow-none dark:hover:bg-[#1E1E24]'
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenCategoriesDirectory}
            className="min-h-[36px] shrink-0 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-[#059669] shadow-[0_1px_2px_rgba(17,17,21,0.04)] whitespace-nowrap cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#34D399] dark:shadow-none dark:hover:bg-[#1E1E24]"
          >
            Browse all
          </button>
        </div>
      </div>

      {/* Desktop Architectural Split Hero */}
      <section className="vylo-hero hidden" aria-hidden="true">
        <div className="min-w-0 space-y-5 md:col-span-6">
          <h1
            className="font-display font-bold tracking-[-0.03em] text-[#111115] dark:text-[#F4F4F5]"
            style={{
              fontSize: 'clamp(1.95rem, 3.6vw, 3.5rem)',
              lineHeight: 1.04,
              textWrap: 'balance',
            }}
          >
            Find something worth keeping.
          </h1>

          <p className="max-w-md text-[15px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA] sm:text-base">
            Discover curated boards, independent makers, and rare pieces from global studios.
          </p>

          <form onSubmit={handleSearchSubmit} className="max-w-lg pt-1">
            <label htmlFor="vylo-intelligent-search" className="sr-only">
              Search anything on VYLO
            </label>
            <div className="relative flex min-w-0 items-center rounded-full bg-white p-1.5 pl-4 shadow-[0_10px_30px_rgba(17,17,21,0.08)] transition-all focus-within:bg-[#FAFAFC] dark:bg-[#16161B] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] dark:focus-within:bg-[#1B1B21]">
              <Search
                className="h-4 w-4 shrink-0 text-[#52525B] dark:text-[#A1A1AA]"
                aria-hidden="true"
              />
              <input
                id="vylo-intelligent-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anything on VYLO..."
                className="min-h-[42px] min-w-0 flex-1 bg-transparent px-3 text-sm text-[#111115] placeholder:text-[#71717A] focus:outline-none dark:text-[#F4F4F5]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="btn-tactile mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] cursor-pointer hover:bg-black/[0.06] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-white/[0.08] dark:hover:text-[#F4F4F5]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search marketplace"
                className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-[#042F2E] cursor-pointer hover:bg-[#34D399] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981]"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>

        <div className="min-w-0 md:col-span-6">
          <HeroScatteredCollage onSelectCategory={handleHeroShowcaseClick} />
        </div>
      </section>

      {onboarding &&
        onboarding.status !== 'completed' &&
        !onboardingBannerDismissed &&
        onOpenOnboarding && (
          <div className="flex flex-col justify-between gap-4 rounded-3xl bg-white px-6 py-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:flex-row sm:items-center sm:px-8 sm:py-6">
            <p className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] sm:text-3xl">
              Ready to start your journey?
            </p>

            <div className="flex w-full shrink-0 flex-col-reverse items-center gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
              {onDismissOnboardingBanner && (
                <button
                  type="button"
                  onClick={onDismissOnboardingBanner}
                  className="min-h-[40px] rounded-full px-4 py-2 text-xs font-medium text-[#52525B] cursor-pointer hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                >
                  Later
                </button>
              )}
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="btn-tactile inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-[#10B981] px-8 py-3.5 text-base font-bold text-[#042F2E] shadow-[0_8px_24px_rgba(16,185,129,0.28)] cursor-pointer hover:bg-[#34D399] sm:w-auto"
              >
                <span>{onboarding.status === 'in_progress' ? 'Resume setup' : 'Get started'}</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

      {/* Desktop Quick Category Icon Discovery Bar */}
      <section aria-label="Quick categories" className="hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 lg:gap-7">
            {QUICK_CATEGORIES.map(({ id, label, Icon }) => {
              const isSelected =
                selectedCategoryId === id ||
                Boolean(selectedCategoryId?.startsWith(id.split('_')[0] + '_'));
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectCategoryId(selectedCategoryId === id ? null : id)}
                  className="group/cat flex flex-col items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981]"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-150 ${
                      isSelected
                        ? 'bg-[#10B981]/15 text-[#059669] dark:bg-[#10B981]/20 dark:text-[#34D399]'
                        : 'bg-white text-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,21,0.04)] group-hover/cat:bg-[#ECEEF2] group-hover/cat:text-[#111115] dark:bg-[#16161B] dark:text-[#D4D4D8] dark:shadow-none dark:group-hover/cat:bg-[#1E1E24] dark:group-hover/cat:text-[#F4F4F5]'
                    }`}
                  >
                    <Icon className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  </span>
                  <span
                    className={`text-xs font-medium tracking-tight transition-colors ${
                      isSelected
                        ? 'font-semibold text-[#059669] dark:text-[#34D399]'
                        : 'text-[#52525B] group-hover/cat:text-[#111115] dark:text-[#A1A1AA] dark:group-hover/cat:text-[#F4F4F5]'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenCategoriesDirectory}
              className="group/cat flex flex-col items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,21,0.04)] transition-all duration-150 group-hover/cat:bg-[#ECEEF2] group-hover/cat:text-[#111115] dark:bg-[#16161B] dark:text-[#D4D4D8] dark:shadow-none dark:group-hover/cat:bg-[#1E1E24] dark:group-hover/cat:text-[#F4F4F5]">
                <LayoutGrid className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium tracking-tight text-[#52525B] group-hover/cat:text-[#111115] dark:text-[#A1A1AA] dark:group-hover/cat:text-[#F4F4F5]">
                More
              </span>
            </button>
          </div>

          <div className="hidden flex-1 xl:block" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenCategoriesDirectory}
            className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#27272A] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#059669] dark:text-[#E4E4E7] dark:hover:text-[#34D399]"
          >
            <span>Browse all categories</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {selectedCategoryId && (
          <div className="mt-4 space-y-2.5 pt-2">
            <CategoryBreadcrumbs
              categoryId={selectedCategoryId}
              onSelectCategory={onSelectCategoryId}
            />
            {activeChildCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeChildCategories.slice(0, 14).map((child) => (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => onSelectCategoryId(child.id)}
                    className="btn-tactile min-h-[34px] shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] hover:text-[#111115] dark:bg-[#16161B] dark:text-[#D4D4D8] dark:shadow-none dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5] cursor-pointer"
                  >
                    {child.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Subcategory Breadcrumbs on Mobile when a category is active */}
      {selectedCategoryId && (
        <div className="space-y-2 md:hidden">
          <CategoryBreadcrumbs
            categoryId={selectedCategoryId}
            onSelectCategory={onSelectCategoryId}
          />
          {activeChildCategories.length > 0 && (
            <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto">
              {activeChildCategories.slice(0, 12).map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onSelectCategoryId(child.id)}
                  className="min-h-[34px] shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,21,0.04)] whitespace-nowrap cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#D4D4D8] dark:shadow-none dark:hover:bg-[#1E1E24]"
                >
                  {child.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Masonry Discovery Feed */}
      <section id="trending-catalog" aria-label="Marketplace pins" className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h2 className="truncate font-display text-lg font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] md:text-2xl">
              {sectionTitle}
            </h2>
            <span className="shrink-0 font-money text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
              {displayedProducts.length}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filter listings by condition or curation"
            className="no-scrollbar inline-flex max-w-full items-center overflow-x-auto rounded-full bg-[#ECEEF2] p-1 dark:bg-[#16161B]"
          >
            {FEED_TABS.map((tab) => {
              const active = feedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFeedTab(tab.id)}
                  className={`min-h-[32px] shrink-0 rounded-full px-3 py-1 text-xs whitespace-nowrap transition-all cursor-pointer sm:px-4 ${
                    active
                      ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                      : 'font-medium text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Refine Controls: City & Facebook-style Price Range */}
        <div className="relative flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative inline-flex items-center">
              <MapPin
                className={`pointer-events-none absolute left-3 h-3.5 w-3.5 ${
                  selectedCity !== 'All'
                    ? 'text-white dark:text-[#0B0B0D]'
                    : 'text-[#52525B] dark:text-[#A1A1AA]'
                }`}
                aria-hidden="true"
              />
              <label htmlFor="location-select" className="sr-only">
                Filter by city
              </label>
              <select
                id="location-select"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className={`min-h-[36px] appearance-none rounded-full pl-8 pr-7 py-1 text-xs font-medium cursor-pointer focus:outline-none transition-colors ${
                  selectedCity !== 'All'
                    ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                    : 'bg-white text-[#27272A] shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#E4E4E7] dark:shadow-none dark:hover:bg-[#1E1E24]'
                }`}
              >
                {cityOptions.map((city) => (
                  <option
                    key={city}
                    value={city}
                    className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                  >
                    {city === 'All' ? 'All Cities' : city}
                  </option>
                ))}
              </select>
              <ChevronDown
                className={`pointer-events-none absolute right-2.5 h-3.5 w-3.5 ${
                  selectedCity !== 'All'
                    ? 'text-white/80 dark:text-[#0B0B0D]/80'
                    : 'text-[#71717A] dark:text-[#A1A1AA]'
                }`}
                aria-hidden="true"
              />
            </div>

            <div ref={pricePopoverRef} className="sm:relative">
              <button
                id="price-select"
                type="button"
                aria-expanded={isPriceOpen}
                aria-haspopup="dialog"
                onClick={() => setIsPriceOpen((prev) => !prev)}
                className={`btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  hasPriceFilter
                    ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                    : 'bg-white text-[#27272A] shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#E4E4E7] dark:shadow-none dark:hover:bg-[#1E1E24]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{priceTriggerLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                    isPriceOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isPriceOpen && (
                <div
                  role="dialog"
                  aria-label="Filter by price range"
                  className="animate-vylo-tab absolute left-0 right-0 top-full z-40 mt-2 rounded-2xl bg-white p-4 shadow-[0_18px_48px_rgba(17,17,21,0.16)] dark:bg-[#16161B] dark:shadow-[0_20px_54px_rgba(0,0,0,0.65)] sm:right-auto sm:w-[340px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      Price Range
                    </p>
                    <span className="font-money text-[11px] tabular-nums text-[#059669] dark:text-[#34D399]">
                      {displayedProducts.length} matching
                    </span>
                  </div>

                  {/* Facebook-style Min / Max Inputs */}
                  <div className="mt-3 flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor="price-min-input"
                        className="mb-1 block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]"
                      >
                        Min
                      </label>
                      <div className="flex items-center rounded-xl bg-[#F0F1F4] px-3 py-2 focus-within:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:focus-within:bg-[#25252E]">
                        <span className="mr-1 font-money text-xs text-[#71717A]" aria-hidden="true">
                          $
                        </span>
                        <input
                          id="price-min-input"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={minPrice}
                          onChange={(e) => setMinPrice(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="0"
                          className="w-full min-w-0 bg-transparent font-money text-sm font-medium tabular-nums text-[#111115] placeholder:text-[#71717A] focus:outline-none dark:text-[#F4F4F5]"
                        />
                      </div>
                    </div>

                    <span className="mt-5 text-xs text-[#71717A]" aria-hidden="true">
                      to
                    </span>

                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor="price-max-input"
                        className="mb-1 block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]"
                      >
                        Max
                      </label>
                      <div className="flex items-center rounded-xl bg-[#F0F1F4] px-3 py-2 focus-within:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:focus-within:bg-[#25252E]">
                        <span className="mr-1 font-money text-xs text-[#71717A]" aria-hidden="true">
                          $
                        </span>
                        <input
                          id="price-max-input"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="Any"
                          className="w-full min-w-0 bg-transparent font-money text-sm font-medium tabular-nums text-[#111115] placeholder:text-[#71717A] focus:outline-none dark:text-[#F4F4F5]"
                        />
                      </div>
                    </div>
                  </div>

                  {isInvalidPriceRange && (
                    <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#DC2626]/10 px-3 py-1.5 text-[11px] text-[#DC2626] dark:bg-[#F87171]/15 dark:text-[#F87171]">
                      <span>Min price is higher than max price.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMinPrice(maxPrice);
                          setMaxPrice(minPrice);
                        }}
                        className="font-semibold underline underline-offset-2 cursor-pointer"
                      >
                        Swap
                      </button>
                    </div>
                  )}

                  {/* Extra Detail: Quick Budget Presets */}
                  <div className="mt-3">
                    <p className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                      Quick budgets
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {PRICE_PRESETS.map((preset) => {
                        const isPresetActive = minPrice === preset.min && maxPrice === preset.max;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setMinPrice(preset.min);
                              setMaxPrice(preset.max);
                            }}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                              isPresetActive
                                ? 'bg-[#10B981] font-semibold text-[#042F2E]'
                                : 'bg-[#F0F1F4] text-[#3F3F46] hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#D4D4D8] dark:hover:bg-[#27272F]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Extra Detail: Live Price Guide for Current Search/City */}
                  {prePriceProducts.length > 0 && (
                    <div className="mt-3 rounded-xl bg-[#F5F5F7] px-3 py-2 text-[11px] text-[#52525B] dark:bg-[#1B1B21] dark:text-[#A1A1AA]">
                      <span>
                        {selectedCity !== 'All' ? `${selectedCity} listings` : 'Listings here'} span{' '}
                        <strong className="font-money tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                          ${priceInsights.min.toLocaleString()} – ${priceInsights.max.toLocaleString()}
                        </strong>{' '}
                        · Typical{' '}
                        <strong className="font-money tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                          ${priceInsights.median.toLocaleString()}
                        </strong>
                        {priceInsights.freeCount > 0 ? ` · ${priceInsights.freeCount} free` : ''}
                      </span>
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMinPrice('');
                        setMaxPrice('');
                      }}
                      disabled={!hasPriceFilter}
                      className="text-xs font-medium text-[#52525B] hover:text-[#111115] disabled:opacity-40 cursor-pointer disabled:cursor-default dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPriceOpen(false)}
                      className="btn-tactile rounded-full bg-[#111115] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                onSelectCategoryId(null);
                setFeedTab('all');
                setSelectedCity('All');
                setMinPrice('');
                setMaxPrice('');
              }}
              className="text-xs font-medium text-[#059669] underline decoration-[#059669]/35 underline-offset-4 cursor-pointer hover:text-[#047857] dark:text-[#34D399] dark:decoration-[#34D399]/35 dark:hover:text-[#6EE7B7]"
            >
              Reset
            </button>
          )}
        </div>

        {displayedProducts.length === 0 ? (
          <div className="mt-6 rounded-3xl bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none">
            <p className="font-display text-lg font-semibold text-[#111115] dark:text-[#F4F4F5]">
              No matching pins
            </p>
            <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Try broadening your category, condition, city, or price range, or publish a new item.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  onSelectCategoryId(null);
                  setFeedTab('all');
                  setSelectedCity('All');
                  setMinPrice('');
                  setMaxPrice('');
                }}
                className="btn-tactile mt-4 min-h-[44px] rounded-full bg-[#111115] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="vylo-masonry-feed">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                seller={sellerMap.get(product.sellerId)}
                isSaved={savedIds.includes(product.id)}
                masonry
                onToggleSave={onToggleSave}
                onInspect={onInspectProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </section>

      {(recentProducts.length > 0 || historyPaused) && (
        <section
          aria-label="Recently viewed listings"
          className="pt-6 md:pt-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-[#111115] dark:text-[#F4F4F5] md:text-lg">
              Recently Viewed
            </h2>
            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={onTogglePauseHistory}
                className="text-[#52525B] underline decoration-black/20 underline-offset-4 hover:text-[#111115] dark:text-[#A1A1AA] dark:decoration-white/20 dark:hover:text-[#F4F4F5] cursor-pointer"
              >
                {historyPaused ? 'Resume history' : 'Pause history'}
              </button>
              {recentProducts.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecentHistory}
                  className="text-[#52525B] underline decoration-black/20 underline-offset-4 hover:text-[#111115] dark:text-[#A1A1AA] dark:decoration-white/20 dark:hover:text-[#F4F4F5] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {historyPaused && recentProducts.length === 0 ? (
            <p className="mt-3 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Viewing history is paused on this device.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {recentProducts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onInspectProduct(item)}
                  className="btn-tactile flex min-w-0 items-center gap-3 rounded-2xl bg-white p-2.5 text-left shadow-[0_1px_2px_rgba(17,17,21,0.04)] cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:shadow-none dark:hover:bg-[#1E1E24]"
                >
                  <div className="aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-xl bg-[#ECEEF2] dark:bg-[#222228]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] font-mono text-[#52525B] dark:text-[#A1A1AA]">
                        {item.currency}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#111115] dark:text-[#F4F4F5]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 font-money text-xs font-medium tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                      {formatListingPrice(item.price, item.currency, item.attributes?.listingMode)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          className="btn-tactile fixed right-4 bottom-24 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[#111115] text-white shadow-[0_10px_28px_rgba(17,17,21,0.22)] transition-all duration-200 hover:bg-[#10B981] hover:text-[#042F2E] focus-visible:outline-2 focus-visible:outline-[#10B981] cursor-pointer dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:shadow-[0_10px_28px_rgba(0,0,0,0.55)] dark:hover:bg-[#10B981] dark:hover:text-[#042F2E] md:right-6 md:bottom-6"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
