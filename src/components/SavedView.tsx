import { MapPin, UserCheck } from 'lucide-react';
import type { Product, Seller } from '../types';
import { ProductCard } from './ProductCard';

interface SavedViewProps {
  products: Product[];
  sellers: Seller[];
  savedIds: string[];
  followedSellerIds: string[];
  onToggleSave: (productId: string) => void;
  onToggleFollowSeller: (sellerId: string) => void;
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onExploreMarketplace: () => void;
}

export function SavedView({
  products,
  sellers,
  savedIds,
  followedSellerIds,
  onToggleSave,
  onToggleFollowSeller,
  onInspectProduct,
  onQuickAdd,
  onExploreMarketplace,
}: SavedViewProps) {
  const sellerMap = new Map(sellers.map((s) => [s.id, s]));
  const savedProducts = products.filter((p) => savedIds.includes(p.id));
  const followedSellers = sellers.filter((s) => followedSellerIds.includes(s.id));

  return (
    <section className="space-y-10 pt-2 sm:pt-4">
      <div className="pb-2">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] sm:text-3xl">
          Saved Boards &amp; Followed Studios
        </h1>
      </div>

      <div>
        <h2 className="font-display text-xl font-bold text-[#111115] dark:text-[#F4F4F5]">
          Saved Pins <span className="font-money tabular-nums">({savedProducts.length})</span>
        </h2>
        {savedProducts.length === 0 ? (
          <div className="mt-4 rounded-3xl bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none">
            <p className="text-sm font-medium text-[#111115] dark:text-[#F4F4F5]">No saved pins yet</p>
            <button
              type="button"
              onClick={onExploreMarketplace}
              className="btn-tactile mt-4 min-h-[44px] rounded-full bg-[#111115] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 lg:grid-cols-4 xl:grid-cols-5">
            {savedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                seller={sellerMap.get(product.sellerId)}
                isSaved
                onToggleSave={onToggleSave}
                onInspect={onInspectProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="font-display text-xl font-bold text-[#111115] dark:text-[#F4F4F5]">
          Followed Studios <span className="font-money tabular-nums">({followedSellers.length})</span>
        </h2>
        {followedSellers.length === 0 ? (
          <p className="mt-3 text-sm text-[#52525B] dark:text-[#A1A1AA]">No followed studios yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {followedSellers.map((seller) => (
              <div
                key={seller.id}
                className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none"
              >
                <div>
                  <p className="font-semibold text-[#111115] dark:text-[#F4F4F5]">{seller.name}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    <MapPin className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                    <span>
                      {seller.city}, {seller.country} · {seller.specialty}
                    </span>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                    {seller.bio}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3">
                  <span className="font-money text-xs font-medium tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                    ★ {seller.rating.toFixed(1)} · {seller.reviewCount} reviews
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFollowSeller(seller.id)}
                    className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#ECEEF2] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                    <span>Following</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
