import { useMemo } from 'react';
import { ArrowRight, Lock, Plus, Search, ShieldAlert, X } from 'lucide-react';
import type { Product, Seller } from '../../../types';
import { ProductCard } from '../../../components/ProductCard';
import {
  getCategoryListingCounts,
  getChildren,
  getEffectivePolicyNotice,
  isCategoryMatch,
  ROOT_CATEGORIES,
} from '../data/categories';
import { PROHIBITED_GOODS_POLICIES } from '../data/safetyPolicies';
import { useCategoryNavigation } from '../hooks/useCategoryNavigation';
import { CategoryBreadcrumbs } from './CategoryBreadcrumbs';
import { CategoryGrid } from './CategoryGrid';

interface CategoriesViewProps {
  products: Product[];
  sellers: Seller[];
  savedIds: string[];
  onToggleSave: (productId: string) => void;
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBrowseInMarketplace: (categoryId: string) => void;
  onOpenCreateListing: (categoryId?: string) => void;
}

export function CategoriesView({
  products,
  sellers,
  savedIds,
  onToggleSave,
  onInspectProduct,
  onQuickAdd,
  onBrowseInMarketplace,
  onOpenCreateListing,
}: CategoriesViewProps) {
  const {
    selectedCategoryId,
    selectedCategory,
    breadcrumbs,
    visibleNodes,
    searchQuery,
    setSearchQuery,
    selectCategory,
    resetNavigation,
  } = useCategoryNavigation(null);

  const sellerMap = useMemo(() => new Map(sellers.map((s) => [s.id, s])), [sellers]);
  const listingCounts = useMemo(() => getCategoryListingCounts(products), [products]);

  const matchingProducts = useMemo(() => {
    if (!selectedCategoryId) return [];
    return products.filter(
      (p) =>
        (!p.listingStatus || p.listingStatus === 'active') &&
        isCategoryMatch(p.categoryId, selectedCategoryId)
    );
  }, [products, selectedCategoryId]);

  const activePolicyNotice = selectedCategoryId
    ? getEffectivePolicyNotice(selectedCategoryId)
    : undefined;

  const currentChildren = selectedCategoryId ? getChildren(selectedCategoryId) : ROOT_CATEGORIES;

  return (
    <section className="min-w-0 space-y-8 pt-2 sm:pt-4">
      <div className="flex flex-col justify-between gap-4 pb-2 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] sm:text-3xl">
            Marketplace Directory
          </h1>
          <p className="mt-1 text-sm text-[#52525B] dark:text-[#A1A1AA]">
            Explore all 21 international categories from fashion, electronics, and property to free local giveaways.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenCreateListing(selectedCategoryId ?? undefined)}
          className="btn-tactile inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2 text-xs font-semibold text-[#042F2E] whitespace-nowrap cursor-pointer hover:bg-[#34D399]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>List an Item</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryBreadcrumbs
          categoryId={selectedCategoryId}
          onSelectCategory={selectCategory}
        />

        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B] dark:text-[#A1A1AA]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find a category (e.g. sneakers, cars, flats)..."
            className="min-h-[42px] w-full rounded-full bg-white pl-10 pr-10 text-xs text-[#111115] placeholder:text-[#71717A] shadow-[0_1px_2px_rgba(17,17,21,0.04)] focus:bg-[#FAFAFC] focus:outline-none dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none dark:focus:bg-[#1E1E24]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {activePolicyNotice && (
        <div
          className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-xs ${
            selectedCategory && !selectedCategory.active
              ? 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#451A1A]/50 dark:text-[#FCA5A5]'
              : 'bg-white text-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:text-[#D4D4D8] dark:shadow-none'
          }`}
        >
          {selectedCategory && !selectedCategory.active ? (
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
          )}
          <p className="leading-relaxed">{activePolicyNotice}</p>
        </div>
      )}

      {searchQuery.trim() ? (
        <div className="space-y-4">
          <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
            {visibleNodes.length} matching categories for &ldquo;{searchQuery}&rdquo;
          </p>
          <CategoryGrid
            categories={visibleNodes}
            selectedCategoryId={selectedCategoryId}
            listingCounts={listingCounts}
            onSelectCategory={selectCategory}
          />
        </div>
      ) : !selectedCategoryId ? (
        <CategoryGrid
          categories={ROOT_CATEGORIES}
          selectedCategoryId={selectedCategoryId}
          listingCounts={listingCounts}
          onSelectCategory={selectCategory}
        />
      ) : (
        <div className="space-y-8">
          <div className="min-w-0 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
            <div className="flex flex-col justify-between gap-4 pb-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-[#111115] dark:text-[#F4F4F5]">
                  {selectedCategory?.label}
                </h2>
                <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  {breadcrumbs.map((b) => b.label).join(' › ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={resetNavigation}
                  className="btn-tactile min-h-[38px] rounded-full bg-[#ECEEF2] px-4 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                >
                  All 21 Categories
                </button>
                <button
                  type="button"
                  onClick={() => onBrowseInMarketplace(selectedCategoryId)}
                  className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-1.5 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                >
                  <span>Filter in Marketplace</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {currentChildren.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                  Subcategories ({currentChildren.length})
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {currentChildren.map((child) => {
                    const count = listingCounts.get(child.id) ?? 0;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => selectCategory(child.id)}
                        className="btn-tactile inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                      >
                        <span>{child.label}</span>
                        {count > 0 && (
                          <span className="font-money text-[11px] tabular-nums text-[#059669] dark:text-[#34D399]">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
                Listings in {selectedCategory?.label}
              </h3>
              <span className="font-money text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                {matchingProducts.length} {matchingProducts.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {matchingProducts.length === 0 ? (
              <div className="mt-4 rounded-3xl bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none">
                <p className="text-sm font-medium text-[#111115] dark:text-[#F4F4F5]">
                  No listings in {selectedCategory?.label} yet
                </p>
                <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  {selectedCategory && !selectedCategory.active
                    ? 'New listings in this category are currently paused pending safety review.'
                    : 'Be the first seller to publish an item in this category.'}
                </p>
                {selectedCategory?.active && (
                  <button
                    type="button"
                    onClick={() => onOpenCreateListing(selectedCategory.id)}
                    className="btn-tactile mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#111115] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Create Listing Here</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 lg:grid-cols-4 xl:grid-cols-5">
                {matchingProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    seller={sellerMap.get(product.sellerId)}
                    isSaved={savedIds.includes(product.id)}
                    onToggleSave={onToggleSave}
                    onInspect={onInspectProduct}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
        <h2 className="font-display text-base font-bold text-[#111115] dark:text-[#F4F4F5]">
          Marketplace Safety &amp; Prohibited Categories
        </h2>
        <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
          To keep international trading safe and compliant, the following items are strictly prohibited across all categories:
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {PROHIBITED_GOODS_POLICIES.map((policy) => (
            <div
              key={policy.id}
              className="rounded-2xl bg-[#F5F5F7] p-3.5 dark:bg-[#1E1E25]"
            >
              <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                {policy.label}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                {policy.reason}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
