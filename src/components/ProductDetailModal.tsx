import { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, UserCheck, UserPlus, X } from 'lucide-react';
import { formatListingPrice } from '../data/marketplace';
import {
  getCategoryBreadcrumbLabels,
  isCategoryProperty,
} from '../features/categories/data/categories';
import type { Product, Seller } from '../types';
import { ProductImageGallery } from './ProductImageGallery';

interface ProductDetailModalProps {
  product: Product | null;
  allProducts: Product[];
  seller?: Seller;
  isSaved: boolean;
  isFollowingSeller: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onToggleFollowSeller: (sellerId: string) => void;
  onAddToBag: (product: Product, variant: string) => void;
  onAddComment: (productId: string, author: string, text: string) => void;
  onOpenInboxForProduct?: (product: Product) => void;
}

type InfoTab = 'details' | 'notes';

const QUICK_INQUIRIES = [
  'Is this item still available?',
  'Can you ship internationally this week?',
  'Can I arrange local viewing or pickup?',
];

export function ProductDetailModal({
  product,
  allProducts,
  seller,
  isSaved,
  isFollowingSeller,
  onClose,
  onSelectProduct,
  onToggleSave,
  onToggleFollowSeller,
  onAddToBag,
  onAddComment,
  onOpenInboxForProduct,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [activeTab, setActiveTab] = useState<InfoTab>('details');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const isOpen = Boolean(product);
  const productId = product?.id ?? null;

  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlScrollBehavior = html.style.scrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyPaddingRight = body.style.paddingRight;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.scrollBehavior = 'auto';
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.paddingRight = prevBodyPaddingRight;
      window.scrollTo(0, scrollY);
      html.style.scrollBehavior = prevHtmlScrollBehavior;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (productId && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [productId]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return allProducts
      .filter((p) => p.id !== product.id && (!p.listingStatus || p.listingStatus === 'active'))
      .slice(0, 3);
  }, [allProducts, product]);

  if (!product) return null;

  const isProperty = isCategoryProperty(product.categoryId);
  const isVehicle = product.categoryId.startsWith('vehicles_');
  const isFree = product.price === 0;
  const breadcrumbs = getCategoryBreadcrumbLabels(product.categoryId);
  const formattedPrice = formatListingPrice(
    product.price,
    product.currency,
    product.attributes?.listingMode
  );

  const activeVariant =
    selectedVariant && product.variants.includes(selectedVariant)
      ? selectedVariant
      : product.variants[0] ?? 'Standard';

  const sellerInitials = seller
    ? seller.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'VY';

  const specRows: Array<{ label: string; value: string }> = [
    { label: 'Condition', value: product.condition },
    { label: 'Location', value: product.origin },
  ];
  if (product.isOneTimeSale) {
    specRows.push({
      label: 'Stock policy',
      value: 'One-time sale — no restocks',
    });
  }

  if (product.attributes?.brand) specRows.push({ label: 'Brand', value: product.attributes.brand });
  if (product.attributes?.size) {
    specRows.push({
      label: 'Size',
      value: product.attributes.sizeSystem
        ? `${product.attributes.size} (${product.attributes.sizeSystem})`
        : product.attributes.size,
    });
  }
  if (product.attributes?.color) specRows.push({ label: 'Colour', value: product.attributes.color });
  if (product.attributes?.fit) specRows.push({ label: 'Fit', value: product.attributes.fit });
  if (product.attributes?.modelName) specRows.push({ label: 'Model', value: product.attributes.modelName });
  if (product.attributes?.storageCapacity) specRows.push({ label: 'Storage', value: product.attributes.storageCapacity });
  if (product.attributes?.connectivity) specRows.push({ label: 'Connectivity', value: product.attributes.connectivity });
  if (product.attributes?.make) {
    specRows.push({
      label: 'Vehicle',
      value: `${product.attributes.year ?? ''} ${product.attributes.make} ${
        product.attributes.vehicleModel ?? ''
      }`.trim(),
    });
  }
  if (product.attributes?.mileageKm !== undefined) {
    specRows.push({ label: 'Mileage', value: `${product.attributes.mileageKm.toLocaleString()} km` });
  }
  if (product.attributes?.propertyType) {
    specRows.push({ label: 'Property Type', value: product.attributes.propertyType });
  }
  if (product.attributes?.bedrooms !== undefined) {
    specRows.push({
      label: 'Layout',
      value: `${product.attributes.bedrooms} Bed · ${product.attributes.bathrooms ?? 1} Bath`,
    });
  }
  if (product.attributes?.floorAreaSqm !== undefined) {
    specRows.push({ label: 'Floor Area', value: `${product.attributes.floorAreaSqm} m²` });
  }
  if (product.attributes?.furnished) {
    specRows.push({ label: 'Furnishing', value: product.attributes.furnished });
  }
  if (product.attributes?.dimensionsCm) {
    specRows.push({ label: 'Dimensions', value: product.attributes.dimensionsCm });
  }

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(product.id, commentAuthor.trim() || 'Guest Buyer', commentText.trim());
    setCommentText('');
  };

  const handleSelectRelated = (item: Product) => {
    setSelectedVariant('');
    setActiveTab('details');
    onSelectProduct(item);
  };

  const isUnavailable = product.stock <= 0 || product.listingStatus === 'sold';
  const primaryActionLabel = isUnavailable
    ? 'Sold'
    : isProperty || isVehicle
      ? 'Message Seller to Arrange Viewing'
      : `Add to Bag — ${formattedPrice}`;

  const handlePrimaryAction = () => {
    if (isUnavailable) return;
    if (isProperty || isVehicle) {
      setActiveTab('notes');
      return;
    }
    onAddToBag(product, activeVariant);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain bg-black/60 p-0 backdrop-blur-sm dark:bg-black/75 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-vylo-modal relative flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white text-[#111115] shadow-2xl dark:bg-[#131317] dark:text-[#F4F4F5] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-black/15 dark:bg-white/20 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close listing details"
          className="btn-tactile absolute top-3.5 right-3.5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#ECEEF2]/95 text-[#111115] backdrop-blur-md cursor-pointer hover:bg-[#DFE2E8] focus-visible:outline-2 focus-visible:outline-[#10B981] dark:bg-[#1E1E25]/95 dark:text-[#F4F4F5] dark:hover:bg-[#27272F] sm:top-4 sm:right-4 sm:h-10 sm:w-10"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div ref={scrollContainerRef} className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
          <div className="grid grid-cols-1 gap-6 p-4 sm:gap-8 sm:p-8 md:grid-cols-12">
            <div className="min-w-0 md:col-span-6">
              <ProductImageGallery product={product} />

              {seller && (
                <div className="mt-4 flex items-center justify-between gap-3 pt-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ECEEF2] font-display text-xs font-semibold text-[#111115] dark:bg-[#1E1E24] dark:text-[#F4F4F5]"
                    >
                      {sellerInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                        {seller.name}
                      </p>
                      <p className="truncate text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        {seller.handle} · {seller.city}, {seller.country}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFollowSeller(seller.id)}
                    className={`btn-tactile inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      isFollowingSeller
                        ? 'bg-[#111115] text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                        : 'bg-[#ECEEF2] text-[#111115] hover:bg-[#DFE2E8] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#27272F]'
                    }`}
                  >
                    {isFollowingSeller ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col justify-between md:col-span-6">
              <div>
                {breadcrumbs.length > 0 && (
                  <p className="pr-10 text-xs font-medium text-[#059669] dark:text-[#34D399]">
                    {breadcrumbs.join(' › ')}
                  </p>
                )}

                <h2
                  id="pdp-title"
                  className="mt-1 pr-8 font-display text-xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] sm:pr-10 sm:text-2xl"
                >
                  {product.title}
                </h2>

                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <p
                    className={`font-money text-2xl font-semibold tabular-nums ${
                      isFree
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : 'text-[#111115] dark:text-[#F4F4F5]'
                    }`}
                  >
                    {formattedPrice}
                  </p>
                  <span className="font-money text-xs text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                    {product.condition} ·{' '}
                    {isUnavailable
                      ? 'Sold'
                      : product.isOneTimeSale
                        ? `One-time sale (${product.stock} available, no restock)`
                        : `${product.stock} available`}{' '}
                    · ★ {product.rating.toFixed(1)}
                  </span>
                </div>

                {product.variants.length > 0 && (
                  <div className="mt-5">
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((variant) => {
                        const selected = activeVariant === variant;
                        return (
                          <button
                            key={variant}
                            type="button"
                            onClick={() => setSelectedVariant(variant)}
                            className={`btn-tactile min-h-[44px] rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap cursor-pointer sm:min-h-[38px] ${
                              selected
                                ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                                : 'bg-[#ECEEF2] text-[#27272A] hover:bg-[#DFE2E8] dark:bg-[#1E1E25] dark:text-[#E4E4E7] dark:hover:bg-[#27272F]'
                            }`}
                          >
                            {variant}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-5 hidden items-center gap-3 md:flex">
                  <button
                    type="button"
                    onClick={handlePrimaryAction}
                    disabled={isUnavailable}
                    className="btn-tactile flex-1 min-h-[44px] rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {primaryActionLabel}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSave(product.id)}
                    aria-label={isSaved ? 'Remove from saved' : 'Save item'}
                    className="btn-tactile flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#27272F]"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isSaved
                          ? 'animate-vylo-pop fill-[#059669] text-[#059669] dark:fill-[#34D399] dark:text-[#34D399]'
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="mt-6">
                  <div className="flex items-center gap-6">
                    {(
                      [
                        { id: 'details', label: 'Details & Specs' },
                        {
                          id: 'notes',
                          label: (
                            <>
                              Message Seller{' '}
                              <span className="font-money tabular-nums">
                                ({product.comments.length})
                              </span>
                            </>
                          ),
                        },
                      ] as const
                    ).map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`relative min-h-[38px] pb-2.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                            active
                              ? 'font-semibold text-[#111115] dark:text-[#F4F4F5]'
                              : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                          }`}
                        >
                          {tab.label}
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#10B981]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div key={activeTab} className="animate-vylo-tab mt-4">
                  {activeTab === 'details' ? (
                    <div className="space-y-4 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                      <p>{product.description}</p>

                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-2 text-xs">
                        {specRows.map((row) => (
                          <div key={row.label}>
                            <dt className="text-[#52525B] dark:text-[#A1A1AA]">{row.label}</dt>
                            <dd className="mt-0.5 font-medium text-[#111115] dark:text-[#F4F4F5]">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {product.materials.length > 0 && (
                        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                          {product.materials.join(' · ')} · {product.sku}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_INQUIRIES.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => setCommentText(prompt)}
                            className="btn-tactile rounded-full bg-[#ECEEF2] px-3 py-1.5 text-[11px] font-medium text-[#27272A] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#1E1E25] dark:text-[#E4E4E7] dark:hover:bg-[#27272F]"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>

                      <div className="mt-3 space-y-2.5">
                        {product.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 dark:bg-[#1B1B21]"
                          >
                            <div className="flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                              <span className="font-semibold text-[#111115] dark:text-[#F4F4F5]">
                                {comment.author}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{comment.createdAt}</span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                              {comment.text}
                            </p>
                          </div>
                        ))}
                      </div>

                      <form
                        onSubmit={handleCommentSubmit}
                        className="mt-3 flex min-w-0 flex-col gap-2 sm:flex-row"
                      >
                        <input
                          type="text"
                          value={commentAuthor}
                          onChange={(e) => setCommentAuthor(e.target.value)}
                          placeholder="Name"
                          className="min-h-[40px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3 py-2 text-xs text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E] sm:w-28"
                        />
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Send message to seller..."
                          className="min-h-[40px] min-w-0 flex-1 rounded-xl bg-[#F0F1F4] px-3 py-2 text-xs text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
                        />
                        <button
                          type="submit"
                          className="btn-tactile min-h-[40px] shrink-0 rounded-full bg-[#111115] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
                        >
                          Send
                        </button>
                      </form>

                      {onOpenInboxForProduct && (
                        <button
                          type="button"
                          onClick={() => onOpenInboxForProduct(product)}
                          className="btn-tactile mt-3 inline-flex min-h-[36px] items-center gap-2 rounded-full bg-[#ECEEF2] px-4 py-1.5 text-xs font-medium text-[#059669] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#1E1E25] dark:text-[#34D399] dark:hover:bg-[#262630]"
                        >
                          <span>Continue conversation in Inbox →</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {relatedProducts.length > 0 && (
            <div className="bg-[#F5F5F7] px-4 py-5 dark:bg-[#0F0F13] sm:px-8 sm:py-6">
              <h3 className="font-display text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                More Like This
              </h3>

              <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-4">
                {relatedProducts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectRelated(item)}
                    className="btn-tactile group/rel flex min-w-0 flex-col items-stretch rounded-2xl bg-white p-2 text-left shadow-[0_1px_2px_rgba(17,17,21,0.04)] cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:shadow-none dark:hover:bg-[#1E1E24] sm:p-3"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#ECEEF2] dark:bg-[#222228]">
                      {(item.images?.[0]?.thumbnailUrl || item.images?.[0]?.url || item.image) ? (
                        <img
                          src={item.images?.[0]?.thumbnailUrl || item.images?.[0]?.url || item.image}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover/rel:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center p-2 text-center text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                          {item.category}
                        </div>
                      )}
                    </div>
                    <div className="mt-2 min-w-0">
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
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 bg-white px-5 py-3.5 pb-safe shadow-[0_-4px_18px_rgba(17,17,21,0.06)] dark:bg-[#131317] dark:shadow-none md:hidden">
          <button
            type="button"
            onClick={() => onToggleSave(product.id)}
            aria-label={isSaved ? 'Remove from saved' : 'Save item'}
            className="btn-tactile flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#27272F]"
          >
            <Heart
              className={`h-5 w-5 ${
                isSaved
                  ? 'animate-vylo-pop fill-[#059669] text-[#059669] dark:fill-[#34D399] dark:text-[#34D399]'
                  : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={handlePrimaryAction}
            disabled={isUnavailable}
            className="btn-tactile flex-1 min-h-[48px] rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {primaryActionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
