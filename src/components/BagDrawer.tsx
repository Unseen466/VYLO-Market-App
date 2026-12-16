import { useState } from 'react';
import { CheckCircle2, Info, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatListingPrice } from '../data/marketplace';
import type { CartItem, OrderRecord, Product } from '../types';

interface BagDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  recentOrder: OrderRecord | null;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onPlaceOrder: (details: {
    customerName: string;
    shippingCity: string;
    marketRegion: 'US' | 'UK' | 'EU' | 'Japan';
  }) => void;
  onClearReceipt: () => void;
}

const FREE_SHIPPING_THRESHOLD = 250;
const SUPPORTED_MARKETS: Array<'US' | 'UK' | 'EU' | 'Japan'> = ['US', 'UK', 'EU', 'Japan'];

export function BagDrawer({
  isOpen,
  onClose,
  cart,
  products,
  recentOrder,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onClearReceipt,
}: BagDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [marketRegion, setMarketRegion] = useState<'US' | 'UK' | 'EU' | 'Japan'>('EU');
  const [formError, setFormError] = useState('');

  if (!isOpen) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const detailedItems = cart
    .map((item) => ({
      ...item,
      product: productMap.get(item.productId),
    }))
    .filter((entry): entry is CartItem & { product: Product } => Boolean(entry.product));

  const subtotal = detailedItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 18;
  const total = subtotal + shipping;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const handleReserve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !shippingCity.trim()) {
      setFormError('Enter your name and city to submit a reservation request.');
      return;
    }
    setFormError('');
    onPlaceOrder({
      customerName: customerName.trim(),
      shippingCity: shippingCity.trim(),
      marketRegion,
    });
    setCustomerName('');
    setShippingCity('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm dark:bg-black/65"
      onClick={onClose}
    >
      <aside
        className="animate-vylo-drawer flex h-full w-full max-w-md flex-col overflow-hidden bg-white text-[#111115] shadow-2xl dark:bg-[#131317] dark:text-[#F4F4F5]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
              Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full text-[#52525B] cursor-pointer hover:bg-black/[0.06] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-white/[0.08] dark:hover:text-[#F4F4F5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-6">
          {recentOrder ? (
            <div className="rounded-2xl bg-[#F5F5F7] p-6 dark:bg-[#1B1B21]">
              <div className="flex items-center gap-2 text-[#059669] dark:text-[#34D399]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                  Reservation {recentOrder.id} Saved
                </span>
              </div>

              <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Inquiry recorded for {recentOrder.customerName} in {recentOrder.shippingCity} (
                {recentOrder.marketRegion} dispatch zone). No live payment was charged.
              </p>

              <div className="mt-4 space-y-2 pt-3 text-sm">
                {recentOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variant}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="truncate text-[#27272A] dark:text-[#E4E4E7]">
                      {item.quantity}x {item.title} ({item.variant})
                    </span>
                    <span className="font-money tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                      ${(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between pt-3 font-semibold text-[#111115] dark:text-[#F4F4F5]">
                <span>Estimated Total</span>
                <span className="font-money tabular-nums">${recentOrder.total.toFixed(2)}</span>
              </div>

              <button
                type="button"
                onClick={onClearReceipt}
                className="btn-tactile mt-5 w-full min-h-[44px] rounded-full bg-[#111115] px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
              >
                Continue Exploring
              </button>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="h-8 w-8 text-[#71717A] dark:text-[#52525B]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#27272A] dark:text-[#E4E4E7]">
                Your bag is empty
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#F5F5F7] px-4 py-3 text-xs text-[#52525B] dark:bg-[#1B1B21] dark:text-[#A1A1AA]">
                {remainingForFreeShipping > 0 ? (
                  <span>
                    <strong className="font-money tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                      ${remainingForFreeShipping.toFixed(0)}
                    </strong>{' '}
                    away from complimentary insured dispatch.
                  </span>
                ) : (
                  <span className="font-medium text-[#059669] dark:text-[#34D399]">
                    Complimentary insured dispatch unlocked.
                  </span>
                )}
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-[#10B981] transition-[width] duration-300"
                    style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {detailedItems.map(({ product, variant, quantity }) => (
                  <div
                    key={`${product.id}-${variant}`}
                    className="flex min-w-0 items-start justify-between gap-3 py-4 sm:gap-4"
                  >
                    <div className="aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-xl bg-[#ECEEF2] dark:bg-[#222229]">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center px-1 text-center text-[10px] text-[#52525B] dark:text-[#A1A1AA]">
                          {product.category}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                        {product.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">{variant}</p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${product.title}`}
                          onClick={() => onUpdateQty(product.id, variant, -1)}
                          className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35] md:h-8 md:w-8"
                        >
                          <Minus className="h-3.5 w-3.5 md:h-3 md:w-3" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center font-money text-xs tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${product.title}`}
                          onClick={() => onUpdateQty(product.id, variant, 1)}
                          className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35] md:h-8 md:w-8"
                        >
                          <Plus className="h-3.5 w-3.5 md:h-3 md:w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span className="font-money text-sm font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                        {formatListingPrice(product.price * quantity, product.currency)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${product.title}`}
                        onClick={() => onRemoveItem(product.id, variant)}
                        className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full text-[#71717A] cursor-pointer hover:text-[#DC2626] dark:hover:text-[#F87171]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReserve} className="space-y-3 pt-4">
                <div className="flex items-start gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2 text-[11px] leading-relaxed text-[#52525B] dark:bg-[#1B1B21] dark:text-[#A1A1AA]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                  <span>
                    Preview reservation only: no card or live payment is processed in this demo. Select a supported dispatch market below.
                  </span>
                </div>

                <div>
                  <label htmlFor="bag-market" className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                    Supported Dispatch Market
                  </label>
                  <div id="bag-market" className="mt-1 grid grid-cols-4 gap-1.5 rounded-full bg-[#ECEEF2] p-1 dark:bg-[#1B1B21]">
                    {SUPPORTED_MARKETS.map((region) => (
                      <button
                        key={region}
                        type="button"
                        onClick={() => setMarketRegion(region)}
                        className={`rounded-full py-1.5 text-xs font-medium cursor-pointer transition-all ${
                          marketRegion === region
                            ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                            : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                        }`}
                      >
                        {region}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1B1B21] dark:text-[#F4F4F5] dark:focus:bg-[#23232B]"
                />
                <input
                  type="text"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="City & country (e.g. London, UK)"
                  className="w-full rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1B1B21] dark:text-[#F4F4F5] dark:focus:bg-[#23232B]"
                />

                {formError && <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">{formError}</p>}

                <div className="space-y-1.5 pt-2 text-sm">
                  <div className="flex justify-between text-[#52525B] dark:text-[#A1A1AA]">
                    <span>Subtotal</span>
                    <span className="font-money font-medium tabular-nums">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#52525B] dark:text-[#A1A1AA]">
                    <span>Estimated Dispatch ({marketRegion})</span>
                    <span className="font-money font-medium tabular-nums">
                      {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 font-semibold text-[#111115] dark:text-[#F4F4F5]">
                    <span>Estimated Total</span>
                    <span className="font-money font-semibold tabular-nums">${total.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-tactile w-full min-h-[48px] rounded-full bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                >
                  Submit Reservation Inquiry —{' '}
                  <span className="font-money tabular-nums">${total.toFixed(2)}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
