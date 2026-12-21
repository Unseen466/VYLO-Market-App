import { useState } from 'react';
import { Car, Gift, Heart, Home, Images, Package, Plus } from 'lucide-react';
import { formatListingPrice } from '../data/marketplace';
import { getCategoryById, isCategoryProperty } from '../features/categories/data/categories';
import type { Product, Seller } from '../types';

interface ProductCardProps {
  product: Product;
  seller?: Seller;
  isSaved: boolean;
  masonry?: boolean;
  onToggleSave: (productId: string) => void;
  onInspect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  seller,
  isSaved,
  masonry = false,
  onToggleSave,
  onInspect,
  onQuickAdd,
}: ProductCardProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const coverImage = product.images?.[0]?.thumbnailUrl || product.images?.[0]?.url || product.image;
  const imgError = !coverImage || failedUrl === coverImage;
  const photoCount = product.images?.length ?? (product.image ? 1 : 0);

  const cityLabel = seller?.city ?? product.origin.split(',')[0]?.trim() ?? product.origin;

  const categoryNode = getCategoryById(product.categoryId);
  const isProperty = isCategoryProperty(product.categoryId);
  const isVehicle = product.categoryId.startsWith('vehicles_');
  const isFree = product.price === 0;
  const isSold = product.listingStatus === 'sold' || product.stock <= 0;

  const formattedPrice = formatListingPrice(
    product.price,
    product.currency,
    product.attributes?.listingMode
  );

  const specSummary = (() => {
    if (product.attributes?.bedrooms !== undefined) {
      return `${product.attributes.bedrooms} Bed · ${product.attributes.bathrooms ?? 1} Bath · ${
        product.attributes.floorAreaSqm ?? 60
      } m²`;
    }
    if (product.attributes?.year && product.attributes?.make) {
      return `${product.attributes.year} · ${
        product.attributes.mileageKm
          ? `${product.attributes.mileageKm.toLocaleString()} km`
          : product.condition
      }`;
    }
    return categoryNode?.label ?? product.category;
  })();

  const FallbackIcon = isProperty ? Home : isVehicle ? Car : isFree ? Gift : Package;

  return (
    <article
      className={`vylo-product-card group flex h-full flex-col ${
        masonry ? 'mb-4 break-inside-avoid sm:mb-5' : ''
      }`}
    >
      <div
        className="vylo-product-media relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#ECEEF2] dark:bg-[#16161B] transition-all duration-200"
      >
        {!imgError && coverImage ? (
          <img
            src={coverImage}
            alt={product.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(coverImage)}
            onClick={() => onInspect(product)}
            className="h-full w-full cursor-pointer object-cover brightness-[0.98] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] group-hover:brightness-100 dark:brightness-[0.95]"
          />
        ) : (
          <div
            onClick={() => onInspect(product)}
            className="flex h-full w-full cursor-pointer flex-col justify-between bg-gradient-to-br from-[#F0F1F4] to-[#E4E6EC] p-4 transition-colors hover:from-[#E6E8EE] hover:to-[#DADDE6] dark:from-[#1A1A20] dark:to-[#131317] dark:hover:from-[#202028] dark:hover:to-[#16161B]"
          >
            <div className="flex items-center justify-between text-[#52525B] dark:text-[#A1A1AA]">
              <FallbackIcon className="h-5 w-5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                {categoryNode?.label ?? product.category}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="font-display text-sm font-semibold leading-snug text-[#111115] dark:text-[#F4F4F5] line-clamp-3">
                {product.title}
              </p>
              <p className="font-money text-[11px] tabular-nums text-[#52525B] dark:text-[#A1A1AA]">{specSummary}</p>
            </div>

            <div className="pt-2 text-[11px] text-[#71717A]">
              {product.origin}
            </div>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />

        {photoCount > 1 && !imgError && (
          <span
            aria-label={`${photoCount} photos`}
            className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#0B0B0D]/75 px-2 py-0.5 font-money text-[10px] font-medium tabular-nums text-[#F4F4F5] backdrop-blur-md"
          >
            <Images className="h-3 w-3" aria-hidden="true" />
            <span>{photoCount}</span>
          </span>
        )}

        <button
          type="button"
          aria-label={isSaved ? `Remove ${product.title} from saved` : `Save ${product.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(product.id);
          }}
          className={`btn-tactile absolute top-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#10B981] sm:h-9 sm:w-9 ${
            isSaved
              ? 'bg-[#0B0B0D]/85 text-[#34D399]'
              : 'bg-[#0B0B0D]/70 text-[#F4F4F5] hover:bg-[#0B0B0D]'
          }`}
        >
          <Heart
            className={`h-4 w-4 ${
              isSaved ? 'animate-vylo-pop fill-[#34D399] text-[#34D399]' : 'text-[#F4F4F5]'
            }`}
            aria-hidden="true"
          />
        </button>

        {!isProperty && !isVehicle && (
          <button
            type="button"
            aria-label={`Add ${product.title} to bag`}
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(product);
            }}
            disabled={isSold}
            className="btn-tactile group/add absolute right-2.5 bottom-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#F4F4F5]/95 text-[#0B0B0D] shadow-md backdrop-blur-md transition-all duration-150 hover:bg-[#10B981] hover:text-[#042F2E] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#10B981] sm:h-9 sm:w-9 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
          >
            <Plus
              className="h-4 w-4 transition-transform duration-200 group-hover/add:rotate-90"
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      <div className="px-1 pt-2">
        <h3
          onClick={() => onInspect(product)}
          className="cursor-pointer text-[13px] font-medium leading-snug text-[#111115] dark:text-[#F4F4F5] line-clamp-2 transition-colors duration-150 hover:text-[#059669] dark:hover:text-[#34D399]"
        >
          {product.title}
        </h3>

        <div className="mt-1 flex items-baseline justify-between gap-2 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span
              className={`font-money text-xs font-semibold tabular-nums shrink-0 ${
                isFree ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#111115] dark:text-[#F4F4F5]'
              }`}
            >
              {formattedPrice}
            </span>
            <span className="truncate text-[#52525B] dark:text-[#A1A1AA]">
              · {isSold ? 'Sold' : product.isOneTimeSale ? 'One-time sale' : product.condition}
            </span>
          </div>

          <span className="shrink-0 truncate text-[#71717A]">{cityLabel}</span>
        </div>
      </div>
    </article>
  );
}
