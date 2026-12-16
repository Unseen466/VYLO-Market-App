import { useEffect, useRef, useState } from 'react';
import {
  Car,
  ChevronLeft,
  ChevronRight,
  Gift,
  Home,
  Maximize2,
  Package,
  X,
} from 'lucide-react';
import { getCategoryBreadcrumbLabels, isCategoryProperty } from '../features/categories';
import type { Product, ProductImage } from '../types';

interface ProductImageGalleryProps {
  product: Product;
}

export function ProductImageGallery({ product }: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const touchStartXRef = useRef<number | null>(null);

  const galleryImages: ProductImage[] =
    product.images && product.images.length > 0
      ? product.images
      : product.image
        ? [
            {
              id: `${product.id}-cover`,
              url: product.image,
              thumbnailUrl: product.image,
              ownerId: product.sellerId,
              isPrimary: true,
              sourceType: 'preset',
            },
          ]
        : [];

  useEffect(() => {
    setActiveIndex(0);
    setFailedIds(new Set());
    setIsLightboxOpen(false);
  }, [product.id]);

  const safeIndex = Math.min(activeIndex, Math.max(0, galleryImages.length - 1));
  const activeImage = galleryImages[safeIndex];
  const hasMultiple = galleryImages.length > 1;

  const goPrev = () => {
    if (!hasMultiple) return;
    setActiveIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
  };

  const goNext = () => {
    if (!hasMultiple) return;
    setActiveIndex((prev) => (prev + 1) % galleryImages.length);
  };

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLightboxOpen(false);
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLightboxOpen, galleryImages.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;
    if (startX === null || endX === null || !hasMultiple) return;
    const delta = startX - endX;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goNext();
    else goPrev();
  };

  const isProperty = isCategoryProperty(product.categoryId);
  const isVehicle = product.categoryId.startsWith('vehicles_');
  const isFree = product.price === 0;
  const breadcrumbs = getCategoryBreadcrumbLabels(product.categoryId);
  const FallbackIcon = isProperty ? Home : isVehicle ? Car : isFree ? Gift : Package;

  const activeFailed = activeImage ? failedIds.has(activeImage.id) : true;

  return (
    <div className="space-y-3">
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#ECEEF2] dark:bg-[#1B1B21]"
      >
        {activeImage && !activeFailed ? (
          <>
            <img
              key={activeImage.id}
              src={activeImage.url}
              alt={activeImage.alt ?? `${product.title} — photo ${safeIndex + 1}`}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedIds((prev) => new Set(prev).add(activeImage.id))
              }
              onClick={() => setIsLightboxOpen(true)}
              className="animate-vylo-tab h-full w-full cursor-zoom-in object-cover"
            />

            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label="Open full-size image viewer"
              className="btn-tactile absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#0B0B0D]/75 text-[#F4F4F5] backdrop-blur-md cursor-pointer hover:bg-[#0B0B0D] md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#F0F1F4] to-[#E4E6EC] p-6 dark:from-[#1C1C23] dark:to-[#131317]">
            <div className="flex items-center justify-between text-[#52525B] dark:text-[#A1A1AA]">
              <FallbackIcon className="h-7 w-7 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
              <span className="font-money text-xs tabular-nums">{product.sku}</span>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
                {product.title}
              </p>
              <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                {breadcrumbs.join(' › ')} · {product.origin}
              </p>
            </div>
          </div>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="btn-tactile absolute top-1/2 left-2.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0B0B0D]/80 text-[#F4F4F5] backdrop-blur-md cursor-pointer hover:bg-[#0B0B0D]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="btn-tactile absolute top-1/2 right-2.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0B0B0D]/80 text-[#F4F4F5] backdrop-blur-md cursor-pointer hover:bg-[#0B0B0D]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-[#0B0B0D]/80 px-2.5 py-1 font-money text-[11px] tabular-nums text-[#F4F4F5] backdrop-blur-md">
              {safeIndex + 1} / {galleryImages.length}
            </span>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="grid grid-cols-5 gap-2">
          {galleryImages.map((img, index) => {
            const isActive = index === safeIndex;
            const thumbFailed = failedIds.has(img.id);
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View photo ${index + 1}`}
                aria-current={isActive ? 'true' : undefined}
                className={`aspect-[3/4] overflow-hidden rounded-xl bg-[#ECEEF2] dark:bg-[#1B1B21] transition-all cursor-pointer ${
                  isActive
                    ? 'opacity-100 scale-[1.02]'
                    : 'opacity-45 hover:opacity-85'
                }`}
              >
                {!thumbFailed ? (
                  <img
                    src={img.thumbnailUrl || img.url}
                    alt={`${product.title} thumbnail ${index + 1}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedIds((prev) => new Set(prev).add(img.id))}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] text-[#71717A]">
                    N/A
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {isLightboxOpen && activeImage && !activeFailed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-size photo viewer"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md"
          onClick={() => setIsLightboxOpen(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close full-size viewer"
            className="btn-tactile absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div
            className="relative flex max-h-[82vh] max-w-4xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeImage.url}
              alt={`${product.title} — photo ${safeIndex + 1}`}
              className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-2xl"
            />

            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="btn-tactile absolute left-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#0B0B0D]/85 text-white shadow-lg cursor-pointer hover:bg-[#0B0B0D]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="btn-tactile absolute right-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#0B0B0D]/85 text-white shadow-lg cursor-pointer hover:bg-[#0B0B0D]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {hasMultiple && (
            <div
              className="mt-4 flex max-w-xl items-center gap-2 overflow-x-auto px-2"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryImages.map((img, index) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl cursor-pointer transition-opacity ${
                    index === safeIndex ? 'opacity-100' : 'opacity-45 hover:opacity-85'
                  }`}
                >
                  <img
                    src={img.thumbnailUrl || img.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
