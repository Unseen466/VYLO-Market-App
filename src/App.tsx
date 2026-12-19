import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  INITIAL_PRODUCTS,
  INITIAL_SELLERS,
  isCustomUserListing,
  normalizeStoredProduct,
} from './data/marketplace';
import { INITIAL_INBOX_THREADS } from './data/inbox';
import { createInitialOrders } from './data/orders';
import { CategoriesView, getCategoryById, type CurrencyCode } from './features/categories';
import { imageStorageProvider } from './features/images';
import {
  canCreateActiveListing,
  canPublishOrReactivateListing,
  createDefaultSubscriptionRecord,
  getActiveListingCount,
  getCountryBillingConfig,
  getDowngradeCatalogPolicy,
  getEntitlementsForPlan,
  getPlanDefinition,
  type BillingInterval,
  type IntlCurrencyCode,
  type MembershipTierId,
  type PaymentProviderId,
  type SellerSubscriptionRecord,
} from './features/membership';
import {
  OnboardingFlow,
  createInitialOnboardingState,
  createInitialUserProfile,
} from './features/onboarding';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  deleteSupabaseProduct,
  fetchSupabasePublicCatalog,
  fetchSupabaseUserState,
  insertSupabaseOrder,
  syncSupabaseFollowedSeller,
  syncSupabaseSavedItem,
  upsertSupabaseInboxThread,
  upsertSupabaseOnboardingState,
  upsertSupabasePreferences,
  upsertSupabaseProduct,
  upsertSupabaseSeller,
  upsertSupabaseSubscription,
  upsertSupabaseUserProfile,
} from './services/supabaseMarketplace';
import type {
  CartItem,
  InboxMessage,
  InboxThread,
  OnboardingState,
  OrderRecord,
  Product,
  Seller,
  SellerSettings,
  ThemeMode,
  UserProfile,
} from './types';
import { Header, type ActiveTab } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MarketplaceView } from './components/MarketplaceView';
import { InboxView } from './components/InboxView';
import { SellerStudioView } from './components/SellerStudioView';
import { SellerProfileView } from './components/SellerProfileView';
import { SavedView } from './components/SavedView';
import { CreateListingView } from './components/CreateListingView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { BagDrawer } from './components/BagDrawer';

const STORAGE_KEYS = {
  products: 'vylo_products_v2',
  legacyProducts: 'vylo_products_v1',
  catalogVersion: 'vylo_catalog_version_v1',
  inbox: 'vylo_inbox_threads_v1',
  cart: 'vylo_cart_v1',
  saved: 'vylo_saved_v1',
  followed: 'vylo_followed_v1',
  orders: 'vylo_orders_v2',
  legacyOrders: 'vylo_orders_v1',
  recent: 'vylo_recent_v1',
  historyPaused: 'vylo_history_paused_v1',
  theme: 'vylo_theme_v2',
  sellers: 'vylo_sellers_v1',
  settings: 'vylo_seller_settings_v1',
  userProfile: 'vylo_user_profile_v1',
  onboarding: 'vylo_onboarding_v1',
  subscription: 'vylo_subscription_v1',
  onboardingBannerDismissed: 'vylo_onboarding_banner_dismissed_v1',
};

const DEFAULT_SELLER_SETTINGS: SellerSettings = {
  activeSellerId: INITIAL_SELLERS[0]?.id ?? 'seller-kuro',
  defaultCurrency: 'USD',
  autoFillListings: true,
  offerAlerts: true,
  messageNotifications: true,
  showOneTimeBadges: true,
  localPickupEnabled: true,
};

const CURRENT_CATALOG_VERSION = '2026-12-real-photos-19-deduped';

function dedupeProductsById(items: Product[]): Product[] {
  const seen = new Set<string>();
  const unique: Product[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      unique.push(item);
    }
  }
  return unique;
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function loadInitialOrders(): OrderRecord[] {
  try {
    const v2 = localStorage.getItem(STORAGE_KEYS.orders);
    if (v2) {
      const parsed = JSON.parse(v2) as OrderRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const legacy = localStorage.getItem(STORAGE_KEYS.legacyOrders);
    const legacyOrders = legacy ? (JSON.parse(legacy) as OrderRecord[]) : [];
    const seeded = createInitialOrders();
    const seenIds = new Set(legacyOrders.map((o) => o.id));
    return [...legacyOrders, ...seeded.filter((o) => !seenIds.has(o.id))];
  } catch {
    return createInitialOrders();
  }
}

function loadInitialProducts(): Product[] {
  try {
    const v2 = localStorage.getItem(STORAGE_KEYS.products);
    if (v2) {
      const parsed = dedupeProductsById(
        (JSON.parse(v2) as Product[]).map(normalizeStoredProduct)
      );
      const savedVersion = localStorage.getItem(STORAGE_KEYS.catalogVersion);
      if (savedVersion !== CURRENT_CATALOG_VERSION) {
        const customOnly = parsed.filter((p) => isCustomUserListing(p.id));
        const existingById = new Map(parsed.map((p) => [p.id, p]));
        const refreshedDefaults = INITIAL_PRODUCTS.map((seed) => {
          const prev = existingById.get(seed.id);
          const merged: Product = prev
            ? {
                ...prev,
                image: seed.image,
                images: undefined,
                isOneTimeSale: prev.isOneTimeSale ?? seed.isOneTimeSale,
              }
            : seed;
          return normalizeStoredProduct(merged);
        });
        localStorage.setItem(STORAGE_KEYS.catalogVersion, CURRENT_CATALOG_VERSION);
        return dedupeProductsById([...customOnly, ...refreshedDefaults]);
      }
      return parsed;
    }
    const v1 = localStorage.getItem(STORAGE_KEYS.legacyProducts);
    if (v1) {
      const legacyParsed = dedupeProductsById(
        (JSON.parse(v1) as Product[]).map(normalizeStoredProduct)
      );
      const customOnly = legacyParsed.filter((p) => isCustomUserListing(p.id));
      localStorage.setItem(STORAGE_KEYS.catalogVersion, CURRENT_CATALOG_VERSION);
      return dedupeProductsById([...customOnly, ...INITIAL_PRODUCTS.map(normalizeStoredProduct)]);
    }
    localStorage.setItem(STORAGE_KEYS.catalogVersion, CURRENT_CATALOG_VERSION);
  } catch {
    // Fall back cleanly
  }
  return INITIAL_PRODUCTS.map(normalizeStoredProduct);
}

function persistProductsSafely(products: Product[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
  } catch {
    // Strip heavy inline base64 previews for images already persisted in IndexedDB
    try {
      const compact = products.map((product) => {
        if (!product.images || product.images.length === 0) return product;
        const compactedImages = product.images.map((img) =>
          img.storagePath ? { ...img, url: '', thumbnailUrl: '' } : img
        );
        const firstHasStorage = Boolean(product.images[0]?.storagePath);
        return {
          ...product,
          image: firstHasStorage ? '' : product.image,
          images: compactedImages,
        };
      });
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(compact));
    } catch {
      // Ignore unrecoverable quota errors cleanly
    }
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('marketplace');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [createPresetCategoryId, setCreatePresetCategoryId] = useState<string | undefined>(undefined);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [products, setProducts] = useState<Product[]>(loadInitialProducts);
  const [sellers, setSellers] = useState<Seller[]>(() =>
    loadStored(STORAGE_KEYS.sellers, INITIAL_SELLERS)
  );
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [sellerSettings, setSellerSettings] = useState<SellerSettings>(() => ({
    ...DEFAULT_SELLER_SETTINGS,
    ...loadStored<Partial<SellerSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [inboxThreads, setInboxThreads] = useState<InboxThread[]>(() =>
    loadStored(STORAGE_KEYS.inbox, INITIAL_INBOX_THREADS)
  );
  const [selectedInboxThreadId, setSelectedInboxThreadId] = useState<string | null>(
    () => INITIAL_INBOX_THREADS[0]?.id ?? null
  );
  const [cart, setCart] = useState<CartItem[]>(() => loadStored(STORAGE_KEYS.cart, []));
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    loadStored(STORAGE_KEYS.saved, ['prod-pour-over'])
  );
  const [followedSellerIds, setFollowedSellerIds] = useState<string[]>(() =>
    loadStored(STORAGE_KEYS.followed, ['seller-kuro'])
  );
  const [orders, setOrders] = useState<OrderRecord[]>(loadInitialOrders);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    loadStored(STORAGE_KEYS.recent, [])
  );
  const [historyPaused, setHistoryPaused] = useState<boolean>(() =>
    loadStored(STORAGE_KEYS.historyPaused, false)
  );

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [recentOrder, setRecentOrder] = useState<OrderRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile>(() => ({
    ...createInitialUserProfile(),
    ...loadStored<Partial<UserProfile>>(STORAGE_KEYS.userProfile, {}),
  }));
  const [onboarding, setOnboarding] = useState<OnboardingState>(() => ({
    ...createInitialOnboardingState(),
    ...loadStored<Partial<OnboardingState>>(STORAGE_KEYS.onboarding, {}),
  }));
  const [subscription, setSubscription] = useState<SellerSubscriptionRecord>(() => {
    const fallbackProfile = createInitialUserProfile();
    const storedProfile = loadStored<Partial<UserProfile>>(STORAGE_KEYS.userProfile, {});
    const cur = (storedProfile.currency || fallbackProfile.currency || 'USD') as IntlCurrencyCode;
    const cc = storedProfile.countryCode || fallbackProfile.countryCode || 'US';
    return {
      ...createDefaultSubscriptionRecord(cur, cc),
      ...loadStored<Partial<SellerSubscriptionRecord>>(STORAGE_KEYS.subscription, {}),
    };
  });
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [studioInitialSection, setStudioInitialSection] = useState<'overview' | 'billing'>('overview');
  const [onboardingBannerDismissed, setOnboardingBannerDismissed] = useState<boolean>(() =>
    loadStored(STORAGE_KEYS.onboardingBannerDismissed, false)
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#F5F5F7' : '#0B0B0D');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Hydrate locally stored IndexedDB images on mount when needed
  useEffect(() => {
    let cancelled = false;
    const hydrateStoredImages = async () => {
      const targets = products.filter((p) =>
        p.images?.some((img) => img.storagePath && (!img.url || !img.thumbnailUrl))
      );
      if (targets.length === 0) return;

      const hydratedMap = new Map<string, Product>();
      for (const product of targets) {
        if (!product.images) continue;
        const nextImages = await Promise.all(
          product.images.map(async (img) => {
            if (!img.storagePath || (img.url && img.thumbnailUrl)) return img;
            const stored = await imageStorageProvider.getStoredImage(img.storagePath);
            if (!stored) return img;
            return {
              ...img,
              url: stored.displayDataUrl,
              thumbnailUrl: stored.thumbnailDataUrl,
              width: stored.width,
              height: stored.height,
            };
          })
        );
        hydratedMap.set(product.id, {
          ...product,
          image: nextImages[0]?.url || product.image,
          images: nextImages,
        });
      }

      if (!cancelled && hydratedMap.size > 0) {
        setProducts((prev) => prev.map((p) => hydratedMap.get(p.id) ?? p));
      }
    };

    void hydrateStoredImages();
    return () => {
      cancelled = true;
    };
    // Run once on initial mount to restore IndexedDB-backed previews
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    persistProductsSafely(products);
    try {
      localStorage.setItem(STORAGE_KEYS.inbox, JSON.stringify(inboxThreads));
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
      localStorage.setItem(STORAGE_KEYS.followed, JSON.stringify(followedSellerIds));
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
      localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recentlyViewedIds));
      localStorage.setItem(STORAGE_KEYS.historyPaused, JSON.stringify(historyPaused));
      localStorage.setItem(STORAGE_KEYS.sellers, JSON.stringify(sellers));
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(sellerSettings));
      localStorage.setItem(STORAGE_KEYS.userProfile, JSON.stringify(userProfile));
      localStorage.setItem(STORAGE_KEYS.onboarding, JSON.stringify(onboarding));
      localStorage.setItem(STORAGE_KEYS.subscription, JSON.stringify(subscription));
      localStorage.setItem(
        STORAGE_KEYS.onboardingBannerDismissed,
        JSON.stringify(onboardingBannerDismissed)
      );
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    products,
    inboxThreads,
    cart,
    savedIds,
    followedSellerIds,
    orders,
    recentlyViewedIds,
    historyPaused,
    sellers,
    sellerSettings,
    userProfile,
    onboarding,
    subscription,
    onboardingBannerDismissed,
  ]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let cancelled = false;

    void supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) {
        setSupabaseUser(data.session?.user ?? null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!cancelled) {
        setSupabaseUser(session?.user ?? null);
      }
    });

    void fetchSupabasePublicCatalog().then((catalog) => {
      if (cancelled || !catalog) return;
      if (catalog.sellers.length > 0) {
        setSellers((prev) => {
          const map = new Map(prev.map((s) => [s.id, s]));
          for (const seller of catalog.sellers) {
            map.set(seller.id, seller);
          }
          return Array.from(map.values());
        });
      }
      if (catalog.products.length > 0) {
        setProducts((prev) => {
          const byId = new Map(catalog.products.map((p) => [p.id, p]));
          const remaining = prev.filter((p) => !byId.has(p.id));
          return dedupeProductsById([...catalog.products, ...remaining]);
        });
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const userId = supabaseUser?.id;
    if (!userId || !isSupabaseConfigured) return;
    let cancelled = false;

    void fetchSupabaseUserState(userId).then((userState) => {
      if (cancelled || !userState) return;
      if (userState.savedIds && userState.savedIds.length > 0) {
        setSavedIds(userState.savedIds);
      }
      if (userState.followedSellerIds && userState.followedSellerIds.length > 0) {
        setFollowedSellerIds(userState.followedSellerIds);
      }
      if (userState.orders && userState.orders.length > 0) {
        setOrders((prev) => {
          const seen = new Set(userState.orders!.map((o) => o.id));
          return [...userState.orders!, ...prev.filter((o) => !seen.has(o.id))];
        });
      }
      if (userState.inboxThreads && userState.inboxThreads.length > 0) {
        setInboxThreads((prev) => {
          const seen = new Set(userState.inboxThreads!.map((t) => t.id));
          return [...userState.inboxThreads!, ...prev.filter((t) => !seen.has(t.id))];
        });
      }
      const prefs = userState.preferences;
      if (prefs) {
        if (prefs.theme === 'light' || prefs.theme === 'dark') {
          setTheme(prefs.theme);
        }
        if (prefs.seller_settings && Object.keys(prefs.seller_settings).length > 0) {
          setSellerSettings((prev) => ({ ...prev, ...prefs.seller_settings }));
        }
        if (Array.isArray(prefs.recently_viewed_ids) && prefs.recently_viewed_ids.length > 0) {
          setRecentlyViewedIds(prefs.recently_viewed_ids);
        }
        if (typeof prefs.history_paused === 'boolean') {
          setHistoryPaused(prefs.history_paused);
        }
      }
      if (userState.userProfile) {
        setUserProfile((prev) => ({ ...prev, ...userState.userProfile }));
      }
      if (userState.onboarding) {
        setOnboarding((prev) => ({ ...prev, ...userState.onboarding }));
      }
      if (userState.subscription) {
        setSubscription((prev) => ({ ...prev, ...userState.subscription }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [supabaseUser?.id]);

  useEffect(() => {
    const userId = supabaseUser?.id;
    if (!userId || !isSupabaseConfigured) return;
    const timer = window.setTimeout(() => {
      void upsertSupabasePreferences(userId, {
        theme,
        sellerSettings,
        recentlyViewedIds,
        historyPaused,
      });
      void upsertSupabaseUserProfile(userId, userProfile);
      void upsertSupabaseOnboardingState(userId, onboarding);
      void upsertSupabaseSubscription(userId, subscription);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [
    supabaseUser?.id,
    theme,
    sellerSettings,
    recentlyViewedIds,
    historyPaused,
    userProfile,
    onboarding,
    subscription,
  ]);

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const rawUnreadInboxCount = inboxThreads.filter((t) => !t.archived && t.unread).length;
  const unreadInboxCount = sellerSettings.messageNotifications ? rawUnreadInboxCount : 0;
  const activeSeller =
    sellers.find((s) => s.id === sellerSettings.activeSellerId) ?? sellers[0];
  const activeListingsCount = getActiveListingCount(products);
  const currentEntitlements = getEntitlementsForPlan(subscription.tierId);
  const createListingCapacity = canCreateActiveListing(
    subscription.tierId,
    activeListingsCount
  );

  const handleInspectProduct = (product: Product) => {
    setInspectedProduct(product);
    if (!historyPaused) {
      setRecentlyViewedIds((prev) => [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 8));
    }
  };

  const handleToggleSave = (productId: string) => {
    const alreadySaved = savedIds.includes(productId);
    setSavedIds((prev) =>
      alreadySaved ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    setToastMessage(alreadySaved ? 'Removed from saved' : 'Saved to your collection');
    void syncSupabaseSavedItem(supabaseUser?.id, productId, !alreadySaved);
  };

  const handleToggleFollowSeller = (sellerId: string) => {
    const alreadyFollowed = followedSellerIds.includes(sellerId);
    const studioName = sellers.find((s) => s.id === sellerId)?.name ?? 'Studio';
    setFollowedSellerIds((prev) =>
      alreadyFollowed ? prev.filter((id) => id !== sellerId) : [...prev, sellerId]
    );
    setToastMessage(alreadyFollowed ? `Unfollowed ${studioName}` : `Following ${studioName}`);
    void syncSupabaseFollowedSeller(supabaseUser?.id, sellerId, !alreadyFollowed);
  };

  const handleAddToBag = (product: Product, variant?: string) => {
    if (product.stock <= 0 || product.listingStatus === 'sold') return;
    const chosenVariant = variant ?? product.variants[0] ?? 'Standard';
    setRecentOrder(null);
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.productId === product.id && item.variant === chosenVariant
      );
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id && item.variant === chosenVariant
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { productId: product.id, variant: chosenVariant, quantity: 1 }];
    });
    setIsBagOpen(true);
  };

  const handleUpdateQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant))
    );
  };

  const handlePlaceOrder = (details: {
    customerName: string;
    shippingCity: string;
    marketRegion: 'US' | 'UK' | 'EU' | 'Japan';
  }) => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const items = cart
      .map((entry) => {
        const product = productMap.get(entry.productId);
        if (!product) return null;
        return {
          productId: product.id,
          title: product.title,
          variant: entry.variant,
          quantity: entry.quantity,
          unitPrice: product.price,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shipping = subtotal === 0 || subtotal >= 250 ? 0 : 18;

    const order: OrderRecord = {
      id: `#VYL-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      customerName: details.customerName,
      shippingCity: details.shippingCity,
      marketRegion: details.marketRegion,
      reservationType: 'Inquiry Reservation',
      items,
      subtotal,
      shipping,
      total: subtotal + shipping,
    };

    const updatedStockProducts: Product[] = [];
    setOrders((prev) => [order, ...prev]);
    setProducts((prev) =>
      prev.map((product) => {
        const orderedQty = items
          .filter((i) => i.productId === product.id)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (orderedQty === 0) return product;
        const nextStock = Math.max(0, product.stock - orderedQty);
        const updatedProduct: Product = {
          ...product,
          stock: nextStock,
          listingStatus: nextStock === 0 ? 'sold' : product.listingStatus,
        };
        updatedStockProducts.push(updatedProduct);
        return updatedProduct;
      })
    );
    setCart([]);
    setRecentOrder(order);
    void insertSupabaseOrder(order, supabaseUser?.id);
    for (const updatedProduct of updatedStockProducts) {
      void upsertSupabaseProduct(updatedProduct, supabaseUser?.id);
    }
  };

  const ensureBuyingThreadForProduct = (product: Product): string => {
    const existing = inboxThreads.find(
      (t) => t.productId === product.id && t.role === 'buying'
    );
    if (existing) return existing.id;

    const seller = sellers.find((s) => s.id === product.sellerId);
    const newThreadId = `thread-${Date.now()}`;
    const newThread: InboxThread = {
      id: newThreadId,
      role: 'buying',
      productId: product.id,
      participantId: seller?.id ?? product.sellerId,
      participantName: seller?.name ?? 'VYLO Seller',
      participantHandle: seller?.handle,
      participantCity: seller ? `${seller.city}, ${seller.country}` : product.origin,
      unread: false,
      archived: false,
      updatedAt: 'Just now',
      messages: [],
    };
    setInboxThreads((prev) => [newThread, ...prev]);
    void upsertSupabaseInboxThread(newThread, supabaseUser?.id);
    return newThreadId;
  };

  const handleAddProductComment = (productId: string, author: string, text: string) => {
    const newComment = {
      id: `c-${Date.now()}`,
      author,
      text,
      createdAt: 'Just now',
    };
    const targetProduct = products.find((p) => p.id === productId);
    if (targetProduct) {
      const updatedProduct: Product = {
        ...targetProduct,
        comments: [...targetProduct.comments, newComment],
      };
      void upsertSupabaseProduct(updatedProduct, supabaseUser?.id);
    }

    setProducts((prev) =>
      prev.map((product) =>
        product.id === productId
          ? { ...product, comments: [...product.comments, newComment] }
          : product
      )
    );
    setInspectedProduct((prev) =>
      prev && prev.id === productId
        ? { ...prev, comments: [...prev.comments, newComment] }
        : prev
    );

    if (targetProduct) {
      const seller = sellers.find((s) => s.id === targetProduct.sellerId);
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
      const outgoingMsg: InboxMessage = {
        id: `m-${Date.now()}`,
        sender: 'me',
        senderName: author || 'You',
        text,
        timestamp: timeLabel,
      };
      const existingThread = inboxThreads.find(
        (t) => t.productId === productId && t.role === 'buying'
      );
      const syncedThread: InboxThread = existingThread
        ? {
            ...existingThread,
            archived: false,
            unread: false,
            updatedAt: 'Just now',
            messages: [...existingThread.messages, outgoingMsg],
          }
        : {
            id: `thread-${Date.now()}`,
            role: 'buying',
            productId: targetProduct.id,
            participantId: seller?.id ?? targetProduct.sellerId,
            participantName: seller?.name ?? 'VYLO Seller',
            participantHandle: seller?.handle,
            participantCity: seller
              ? `${seller.city}, ${seller.country}`
              : targetProduct.origin,
            unread: false,
            archived: false,
            updatedAt: 'Just now',
            messages: [outgoingMsg],
          };

      setInboxThreads((prev) => [
        syncedThread,
        ...prev.filter((t) => t.id !== syncedThread.id),
      ]);
      void upsertSupabaseInboxThread(syncedThread, supabaseUser?.id);
      setToastMessage('Message sent to Inbox');
    }
  };

  const handleOpenInboxForProduct = (product: Product) => {
    const threadId = ensureBuyingThreadForProduct(product);
    setSelectedInboxThreadId(threadId);
    const existing = inboxThreads.find((t) => t.id === threadId);
    if (existing) {
      void upsertSupabaseInboxThread(
        { ...existing, unread: false, archived: false },
        supabaseUser?.id
      );
    }
    setInboxThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, unread: false, archived: false } : t
      )
    );
    setInspectedProduct(null);
    setActiveTab('inbox');
  };

  const handleSelectInboxThread = (threadId: string | null) => {
    setSelectedInboxThreadId(threadId);
    if (!threadId) return;
    const existing = inboxThreads.find((t) => t.id === threadId);
    if (existing && existing.unread) {
      void upsertSupabaseInboxThread({ ...existing, unread: false }, supabaseUser?.id);
    }
    setInboxThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unread: false } : t))
    );
  };

  const handleSendInboxMessage = (
    threadId: string,
    text: string,
    offerAmount?: number
  ) => {
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });

    const target = inboxThreads.find((t) => t.id === threadId);
    if (target) {
      const product = products.find((p) => p.id === target.productId);
      const nextMessage: InboxMessage = {
        id: `m-${Date.now()}`,
        sender: 'me',
        senderName: 'You',
        text,
        timestamp: timeLabel,
        offer:
          offerAmount !== undefined
            ? {
                amount: offerAmount,
                currency: product?.currency ?? 'USD',
                status: 'pending',
              }
            : undefined,
      };
      const updated: InboxThread = {
        ...target,
        unread: false,
        archived: false,
        updatedAt: 'Just now',
        messages: [...target.messages, nextMessage],
      };
      setInboxThreads((prev) => [updated, ...prev.filter((t) => t.id !== threadId)]);
      void upsertSupabaseInboxThread(updated, supabaseUser?.id);
    }
  };

  const handleRespondToInboxOffer = (
    threadId: string,
    messageId: string,
    decision: 'accepted' | 'declined'
  ) => {
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });

    const target = inboxThreads.find((t) => t.id === threadId);
    if (target) {
      const targetMessage = target.messages.find((m) => m.id === messageId);
      const updatedMessages = target.messages.map((m) =>
        m.id === messageId && m.offer
          ? { ...m, offer: { ...m.offer, status: decision } }
          : m
      );
      const confirmation: InboxMessage = {
        id: `m-${Date.now()}`,
        sender: 'me',
        senderName: 'You',
        text:
          decision === 'accepted'
            ? `Accepted your offer of ${targetMessage?.offer?.currency ?? 'USD'} ${targetMessage?.offer?.amount ?? ''}.`
            : `Declined the offer of ${targetMessage?.offer?.currency ?? 'USD'} ${targetMessage?.offer?.amount ?? ''}.`,
        timestamp: timeLabel,
      };
      const updatedThread: InboxThread = {
        ...target,
        unread: false,
        updatedAt: 'Just now',
        messages: [...updatedMessages, confirmation],
      };
      setInboxThreads((prev) =>
        prev.map((thread) => (thread.id === threadId ? updatedThread : thread))
      );
      void upsertSupabaseInboxThread(updatedThread, supabaseUser?.id);
    }
    setToastMessage(decision === 'accepted' ? 'Offer accepted' : 'Offer declined');
  };

  const handleToggleInboxUnread = (threadId: string) => {
    const target = inboxThreads.find((t) => t.id === threadId);
    if (target) {
      void upsertSupabaseInboxThread(
        { ...target, unread: !target.unread },
        supabaseUser?.id
      );
    }
    setInboxThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unread: !t.unread } : t))
    );
  };

  const handleToggleInboxArchive = (threadId: string) => {
    const current = inboxThreads.find((t) => t.id === threadId);
    if (current) {
      void upsertSupabaseInboxThread(
        { ...current, archived: !current.archived },
        supabaseUser?.id
      );
    }
    setInboxThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, archived: !t.archived } : t))
    );
    setToastMessage(current?.archived ? 'Restored to Inbox' : 'Conversation archived');
  };

  const handleToggleInboxMeetup = (threadId: string) => {
    const current = inboxThreads.find((t) => t.id === threadId);
    if (current) {
      const updated: InboxThread = {
        ...current,
        hasMeetup: !current.hasMeetup,
        meetupNote: !current.hasMeetup
          ? current.meetupNote || 'Local pickup / meetup marked'
          : current.meetupNote,
      };
      void upsertSupabaseInboxThread(updated, supabaseUser?.id);
    }
    setInboxThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              hasMeetup: !t.hasMeetup,
              meetupNote: !t.hasMeetup
                ? t.meetupNote || 'Local pickup / meetup marked'
                : t.meetupNote,
            }
          : t
      )
    );
  };

  const handlePublishListing = (
    listingData: Omit<Product, 'id' | 'sku' | 'likes' | 'rating' | 'comments'>,
    editingProductId?: string
  ) => {
    const sellerForProduct = sellers.find((s) => s.id === listingData.sellerId);

    const syncListingToSupabase = async (productToSync: Product) => {
      if (!supabaseUser?.id) return;
      if (sellerForProduct) {
        await upsertSupabaseSeller(sellerForProduct, supabaseUser.id);
      }
      await upsertSupabaseProduct(productToSync, supabaseUser.id);
    };

    if (editingProductId) {
      const existing = products.find((p) => p.id === editingProductId);
      const wasAlreadyActive = Boolean(
        existing && existing.listingStatus === 'active' && existing.stock > 0
      );
      const wantsActive = listingData.listingStatus === 'active' && listingData.stock > 0;
      const capacityCheck = wantsActive
        ? canPublishOrReactivateListing(subscription.tierId, activeListingsCount, wasAlreadyActive)
        : null;
      const effectiveStatus =
        capacityCheck && !capacityCheck.allowed ? 'draft' : listingData.listingStatus;

      const updatedProduct: Product | null = existing
        ? {
            ...existing,
            ...listingData,
            listingStatus: effectiveStatus,
            id: existing.id,
            sku: existing.sku,
            likes: existing.likes,
            rating: existing.rating,
            comments: existing.comments,
          }
        : null;
      if (updatedProduct) {
        setProducts((prev) =>
          prev.map((product) => (product.id === editingProductId ? updatedProduct : product))
        );
        setInspectedProduct((prev) =>
          prev && prev.id === editingProductId ? updatedProduct : prev
        );
        void syncListingToSupabase(updatedProduct);
      }
      setToastMessage(
        capacityCheck && !capacityCheck.allowed
          ? `Active listing limit reached — saved "${listingData.title}" as draft`
          : `Updated "${listingData.title}"`
      );
      return;
    }

    const wantsNewActive = listingData.listingStatus === 'active' && listingData.stock > 0;
    const newCapacity = wantsNewActive
      ? canCreateActiveListing(subscription.tierId, activeListingsCount)
      : null;
    const finalStatus =
      newCapacity && !newCapacity.allowed ? 'draft' : listingData.listingStatus;

    const id = `prod-custom-${Date.now()}`;
    const sku = `VYL-${Math.floor(700 + Math.random() * 299)}`;
    const newProduct: Product = {
      ...listingData,
      listingStatus: finalStatus,
      id,
      sku,
      likes: 1,
      rating: 5.0,
      comments: [],
    };
    setProducts((prev) => [newProduct, ...prev]);
    void syncListingToSupabase(newProduct);

    setToastMessage(
      newCapacity && !newCapacity.allowed
        ? `Listing limit reached — saved "${newProduct.title}" as draft`
        : newProduct.listingStatus === 'draft'
          ? `Saved "${newProduct.title}" as draft`
          : `Published "${newProduct.title}"`
    );
  };

  const handleAdjustStock = (productId: string, delta: number) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const nextStock = Math.max(0, target.stock + delta);
    const wasAlreadyActive = target.listingStatus === 'active' && target.stock > 0;
    const nextWantsActive = nextStock > 0;

    if (!wasAlreadyActive && nextWantsActive) {
      const check = canPublishOrReactivateListing(
        subscription.tierId,
        activeListingsCount,
        false
      );
      if (!check.allowed) {
        setToastMessage('Active listing limit reached — upgrade your plan or pause another item');
        return;
      }
    }

    const updatedTarget: Product = {
      ...target,
      stock: nextStock,
      listingStatus: nextStock === 0 ? 'sold' : 'active',
    };
    void upsertSupabaseProduct(updatedTarget, supabaseUser?.id);
    setProducts((prev) => prev.map((p) => (p.id === productId ? updatedTarget : p)));
  };

  const handleDeleteCustomListing = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (target?.images) {
      const paths = target.images
        .map((img) => img.storagePath)
        .filter((p): p is string => Boolean(p));
      if (paths.length > 0) {
        void imageStorageProvider.cleanupAbandonedUploads(paths, target.sellerId);
      }
    }
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setInboxThreads((prev) => prev.filter((thread) => thread.productId !== productId));
    void deleteSupabaseProduct(productId, supabaseUser?.id);
    setToastMessage('Listing removed');
  };

  const handleDuplicateListing = (product: Product) => {
    if (!currentEntitlements.listingDuplication) {
      setStudioInitialSection('billing');
      setToastMessage('Listing duplication requires VYLO Plus or Business');
      return;
    }
    const capacity = canCreateActiveListing(subscription.tierId, activeListingsCount);
    const nextStatus = capacity.allowed ? 'active' : 'draft';
    const duplicated: Product = {
      ...product,
      id: `prod-custom-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      sku: `VYL-${Math.floor(700 + Math.random() * 299)}`,
      title: `${product.title} (Copy)`,
      stock: Math.max(1, product.stock),
      listingStatus: nextStatus,
      likes: 0,
      comments: [],
    };
    setProducts((prev) => [duplicated, ...prev]);
    void upsertSupabaseProduct(duplicated, supabaseUser?.id);
    setToastMessage(
      capacity.allowed
        ? `Duplicated "${product.title}"`
        : 'Listing limit reached — duplicated as draft'
    );
  };

  const handleBulkUpdateListingStatus = (
    productIds: string[],
    targetStatus: 'active' | 'draft'
  ) => {
    if (!currentEntitlements.bulkEditing || productIds.length === 0) return;
    const idSet = new Set(productIds);

    if (targetStatus === 'draft') {
      const updatedList: Product[] = [];
      setProducts((prev) =>
        prev.map((p) => {
          if (!idSet.has(p.id)) return p;
          const next = { ...p, listingStatus: 'draft' as const };
          updatedList.push(next);
          return next;
        })
      );
      for (const item of updatedList) {
        void upsertSupabaseProduct(item, supabaseUser?.id);
      }
      setToastMessage(`Moved ${updatedList.length} listings to draft`);
      return;
    }

    const limit = currentEntitlements.activeListingLimit;
    let remainingSlots = limit === null ? Number.MAX_SAFE_INTEGER : Math.max(0, limit - activeListingsCount);
    let activatedCount = 0;
    let skippedCount = 0;
    const updatedList: Product[] = [];

    setProducts((prev) =>
      prev.map((p) => {
        if (!idSet.has(p.id)) return p;
        const alreadyActive = p.listingStatus === 'active' && p.stock > 0;
        if (alreadyActive) return p;
        if (remainingSlots <= 0) {
          skippedCount++;
          return p;
        }
        remainingSlots--;
        activatedCount++;
        const next: Product = {
          ...p,
          listingStatus: 'active',
          stock: Math.max(1, p.stock),
        };
        updatedList.push(next);
        return next;
      })
    );
    for (const item of updatedList) {
      void upsertSupabaseProduct(item, supabaseUser?.id);
    }
    setToastMessage(
      skippedCount > 0
        ? `Activated ${activatedCount} listings; ${skippedCount} kept as draft due to plan limit`
        : `Activated ${activatedCount} listings`
    );
  };

  const handleImportCsvListings = (
    rows: Array<{ title: string; price: number; stock: number; categoryId: string }>
  ) => {
    if (!currentEntitlements.csvImport) return;
    const limit = currentEntitlements.activeListingLimit;
    let remainingSlots = limit === null ? Number.MAX_SAFE_INTEGER : Math.max(0, limit - activeListingsCount);
    const created: Product[] = rows.map((row, idx) => {
      const canActivate = remainingSlots > 0;
      if (canActivate) remainingSlots--;
      const cat = getCategoryById(row.categoryId);
      const originCity = activeSeller ? `${activeSeller.city}, ${activeSeller.country}` : 'Global';
      return normalizeStoredProduct({
        id: `prod-custom-${Date.now()}-${idx}`,
        sku: `VYL-${Math.floor(700 + Math.random() * 299)}`,
        title: row.title,
        category: cat?.label ?? 'Other & Miscellaneous',
        categoryId: cat?.id ?? 'other_misc',
        price: row.price,
        currency: sellerSettings.defaultCurrency,
        condition: 'Like new',
        listingStatus: canActivate ? 'active' : 'draft',
        sellerId: activeSeller?.id ?? sellerSettings.activeSellerId,
        origin: originCity,
        materials: [],
        variants: ['Standard'],
        stock: Math.max(1, row.stock),
        rating: 5.0,
        likes: 0,
        image: '',
        description: `${row.title} imported via CSV.`,
        keywords: row.title.toLowerCase().split(/\s+/).slice(0, 4),
        comments: [],
      });
    });
    setProducts((prev) => [...created, ...prev]);
    for (const item of created) {
      void upsertSupabaseProduct(item, supabaseUser?.id);
    }
  };

  const handleChangePlan = (
    nextTierId: MembershipTierId,
    options?: { billingInterval?: BillingInterval }
  ) => {
    if (nextTierId === 'enterprise') {
      setToastMessage('Enterprise enquiries are handled per agreement — plans stay untouched.');
      return;
    }
    const nextPlan = getPlanDefinition(nextTierId);
    const downgradePolicy = getDowngradeCatalogPolicy(nextTierId, activeListingsCount);

    setSubscription((prev) => ({
      ...prev,
      tierId: nextTierId,
      billingInterval: options?.billingInterval ?? prev.billingInterval,
      status: 'active',
      cancelAtPeriodEnd: false,
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd:
        nextTierId === 'free'
          ? null
          : new Date(
              Date.now() +
                ((options?.billingInterval ?? prev.billingInterval) === 'annual' ? 365 : 30) *
                  86400000
            ).toISOString(),
    }));
    setOnboarding((prev) => ({ ...prev, selectedPlanId: nextTierId }));
    setToastMessage(
      downgradePolicy.exceedsTargetLimit
        ? `Switched to ${nextPlan.name}. All ${activeListingsCount} existing listings remain preserved.`
        : `Switched to ${nextPlan.name}`
    );
  };

  const handleChangeBillingInterval = (billingInterval: BillingInterval) => {
    setSubscription((prev) => ({ ...prev, billingInterval }));
  };

  const handleChangeRegionBilling = (patch: {
    countryCode?: string;
    currency?: IntlCurrencyCode;
    providerId?: PaymentProviderId;
  }) => {
    setSubscription((prev) => {
      const nextCountry = patch.countryCode
        ? getCountryBillingConfig(patch.countryCode)
        : getCountryBillingConfig(prev.countryCode);
      const nextProvider =
        patch.providerId ??
        (nextCountry.supportedProviders.includes(prev.providerId)
          ? prev.providerId
          : nextCountry.supportedProviders[0] ?? 'stripe');
      return {
        ...prev,
        countryCode: nextCountry.code,
        currency: patch.currency ?? nextCountry.defaultCurrency,
        providerId: nextProvider,
      };
    });
  };

  const handleToggleCancelAtPeriodEnd = () => {
    setSubscription((prev) => {
      const nextCancel = !prev.cancelAtPeriodEnd;
      setToastMessage(
        nextCancel
          ? 'Subscription scheduled to revert to Free at period end'
          : 'Auto-renewal resumed'
      );
      return {
        ...prev,
        cancelAtPeriodEnd: nextCancel,
        currentPeriodEnd:
          prev.currentPeriodEnd ?? new Date(Date.now() + 30 * 86400000).toISOString(),
      };
    });
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setIsOnboardingOpen(false);
    if (tab !== 'create') {
      setEditingProduct(null);
    } else if (activeTab !== 'create') {
      setEditingProduct(null);
    }
    if (tab === 'seller') {
      setStudioInitialSection('overview');
    }
    setActiveTab(tab);
  };

  const handleOpenCreateListing = (presetCatId?: string) => {
    setIsOnboardingOpen(false);
    setEditingProduct(null);
    setCreatePresetCategoryId(presetCatId);
    setActiveTab('create');
  };

  const handleEditListing = (product: Product) => {
    setIsOnboardingOpen(false);
    setCreatePresetCategoryId(undefined);
    setEditingProduct(product);
    setActiveTab('create');
  };

  const handleUpdateSeller = (updated: Seller) => {
    setSellers((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setToastMessage(`Saved profile for ${updated.name}`);
    void upsertSupabaseSeller(updated, supabaseUser?.id);
  };

  const handleUpdateSettings = (patch: Partial<SellerSettings>) => {
    setSellerSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateUserProfile = (patch: Partial<UserProfile>) => {
    setUserProfile((prev) => {
      const next = { ...prev, ...patch };
      if (patch.currency && ['USD', 'EUR', 'GBP', 'JPY'].includes(patch.currency)) {
        setSellerSettings((s) => ({ ...s, defaultCurrency: patch.currency as CurrencyCode }));
      }
      if (patch.currency || patch.countryCode) {
        setSubscription((sub) => ({
          ...sub,
          currency: (patch.currency as IntlCurrencyCode | undefined) ?? sub.currency,
          countryCode: patch.countryCode ?? sub.countryCode,
        }));
      }
      return next;
    });
  };

  const handleUpdateOnboarding = (patch: Partial<OnboardingState>) => {
    setOnboarding((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleOpenOnboarding = () => {
    setOnboarding((prev) => ({
      ...prev,
      currentStep: prev.status === 'completed' ? 'intent' : prev.currentStep,
    }));
    setIsOnboardingOpen(true);
  };

  const handleCompleteOnboarding = (destination: 'marketplace' | 'create' | 'seller') => {
    const completedSteps = Array.from(
      new Set([...onboarding.completedSteps, 'welcome', 'intent', 'interests', 'profile', 'complete'])
    ) as OnboardingState['completedSteps'];

    setOnboarding((prev) => ({
      ...prev,
      status: 'completed',
      currentStep: 'complete',
      completedSteps,
      updatedAt: new Date().toISOString(),
    }));
    setOnboardingBannerDismissed(true);

    if (onboarding.selectedPlanId !== 'enterprise') {
      setSubscription((prev) => ({
        ...prev,
        tierId: onboarding.selectedPlanId,
        currency: (userProfile.currency as IntlCurrencyCode) || prev.currency,
        countryCode: userProfile.countryCode || prev.countryCode,
      }));
    }

    if (['USD', 'EUR', 'GBP', 'JPY'].includes(userProfile.currency)) {
      setSellerSettings((prev) => ({
        ...prev,
        defaultCurrency: userProfile.currency as CurrencyCode,
      }));
    }

    if (onboarding.intent !== 'shopping' && onboarding.storeName.trim()) {
      const locParts = onboarding.storeLocation
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
      const parsedCity = locParts[0] || activeSeller?.city || userProfile.country;
      const parsedCountry = locParts[1] || userProfile.country;
      const cleanName = onboarding.storeName.trim();
      const rawSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '');
      const nextHandle = userProfile.username.trim()
        ? userProfile.username.trim().startsWith('@')
          ? userProfile.username.trim()
          : `@${userProfile.username.trim()}`
        : `@${rawSlug || 'vylostudio'}`;

      const isSeededStudio = INITIAL_SELLERS.some((s) => s.id === sellerSettings.activeSellerId);
      const targetSellerId = isSeededStudio
        ? 'seller-user-studio'
        : sellerSettings.activeSellerId;

      const nextSeller: Seller = {
        id: targetSellerId,
        name: cleanName,
        handle: nextHandle,
        city: parsedCity,
        country: parsedCountry,
        specialty:
          getCategoryById(onboarding.storeCategoryId)?.label ??
          activeSeller?.specialty ??
          'Curated Goods',
        rating: activeSeller?.rating ?? 5.0,
        reviewCount: activeSeller?.reviewCount ?? 0,
        followers: activeSeller?.followers ?? 1,
        verifiedSince: '2026',
        bio:
          onboarding.storeDescription.trim() ||
          `${cleanName} — independent storefront on VYLO.`,
        sellerType: onboarding.sellerType,
        primaryCategoryId: onboarding.storeCategoryId,
        logoUrl: onboarding.storeLogoUrl,
        bannerUrl: onboarding.storeBannerUrl,
      };

      setSellers((prev) => {
        const exists = prev.some((s) => s.id === targetSellerId);
        return exists
          ? prev.map((s) => (s.id === targetSellerId ? nextSeller : s))
          : [nextSeller, ...prev];
      });
      setSellerSettings((prev) => ({ ...prev, activeSellerId: targetSellerId }));
      void upsertSupabaseSeller(nextSeller, supabaseUser?.id);
    }

    setIsOnboardingOpen(false);
    if (destination === 'create') {
      handleOpenCreateListing();
    } else if (destination === 'seller') {
      setStudioInitialSection('overview');
      setActiveTab('seller');
    } else {
      setActiveTab('marketplace');
    }
    setToastMessage('Welcome to VYLO — your setup is saved');
  };

  const handleResetDemoData = () => {
    setProducts(INITIAL_PRODUCTS.map(normalizeStoredProduct));
    setSellers(INITIAL_SELLERS);
    setInboxThreads(INITIAL_INBOX_THREADS);
    setOrders(createInitialOrders());
    setSavedIds(['prod-pour-over']);
    setFollowedSellerIds(['seller-kuro']);
    setRecentlyViewedIds([]);
    setSellerSettings(DEFAULT_SELLER_SETTINGS);
    setUserProfile(createInitialUserProfile());
    setOnboarding(createInitialOnboardingState());
    setSubscription(createDefaultSubscriptionRecord());
    setOnboardingBannerDismissed(false);
    setToastMessage('Demo marketplace data reset');
  };

  const sellerMap = new Map(sellers.map((s) => [s.id, s]));

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#F5F5F7] text-[#111115] transition-colors duration-200 dark:bg-[#0B0B0D] dark:text-[#F4F4F5]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        bagCount={bagCount}
        unreadInboxCount={unreadInboxCount}
        activeSeller={activeSeller}
        onOpenBag={() => setIsBagOpen(true)}
      />

      <main className="mx-auto w-full min-w-0 max-w-[1360px] flex-1 px-3 pb-24 pt-2 sm:px-6 md:pb-20 md:pt-4">
        <div key={isOnboardingOpen ? 'onboarding' : activeTab} className="animate-vylo-view">
          {isOnboardingOpen ? (
            <OnboardingFlow
              onboarding={onboarding}
              userProfile={userProfile}
              billingInterval={subscription.billingInterval}
              authUserEmail={supabaseUser?.email ?? null}
              onChangeOnboarding={handleUpdateOnboarding}
              onChangeUserProfile={handleUpdateUserProfile}
              onChangeBillingInterval={handleChangeBillingInterval}
              onCompleteOnboarding={handleCompleteOnboarding}
              onExitForLater={() => {
                setIsOnboardingOpen(false);
                setToastMessage('Onboarding progress saved');
              }}
            />
          ) : (
            <>
              {activeTab === 'marketplace' && (
                <MarketplaceView
                  products={products}
                  sellers={sellers}
                  savedIds={savedIds}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategoryId={setSelectedCategoryId}
                  recentlyViewedIds={recentlyViewedIds}
                  historyPaused={historyPaused}
                  onClearRecentHistory={() => setRecentlyViewedIds([])}
                  onTogglePauseHistory={() => setHistoryPaused((prev) => !prev)}
                  onToggleSave={handleToggleSave}
                  onInspectProduct={handleInspectProduct}
                  onQuickAdd={(product) => handleAddToBag(product)}
                  onOpenCategoriesDirectory={() => setActiveTab('categories')}
                  interestCategoryIds={onboarding.interestCategoryIds}
                  onboarding={onboarding}
                  onboardingBannerDismissed={onboardingBannerDismissed}
                  onOpenOnboarding={handleOpenOnboarding}
                  onDismissOnboardingBanner={() => setOnboardingBannerDismissed(true)}
                />
              )}

              {activeTab === 'categories' && (
                <CategoriesView
                  products={products}
                  sellers={sellers}
                  savedIds={savedIds}
                  onToggleSave={handleToggleSave}
                  onInspectProduct={handleInspectProduct}
                  onQuickAdd={(product) => handleAddToBag(product)}
                  onBrowseInMarketplace={(categoryId) => {
                    setSelectedCategoryId(categoryId);
                    setActiveTab('marketplace');
                  }}
                  onOpenCreateListing={handleOpenCreateListing}
                />
              )}

              {activeTab === 'inbox' && (
                <InboxView
                  threads={inboxThreads}
                  products={products}
                  sellers={sellers}
                  selectedThreadId={selectedInboxThreadId}
                  onSelectThread={handleSelectInboxThread}
                  onSendMessage={handleSendInboxMessage}
                  onRespondToOffer={handleRespondToInboxOffer}
                  onToggleUnread={handleToggleInboxUnread}
                  onToggleArchive={handleToggleInboxArchive}
                  onToggleMeetup={handleToggleInboxMeetup}
                  onInspectProduct={handleInspectProduct}
                  onQuickAdd={(product) => handleAddToBag(product)}
                />
              )}

              {activeTab === 'seller' && (
                <SellerStudioView
                  products={products}
                  sellers={sellers}
                  orders={orders}
                  inboxThreads={inboxThreads}
                  theme={theme}
                  subscription={subscription}
                  initialSection={studioInitialSection}
                  onChangePlan={handleChangePlan}
                  onChangeBillingInterval={handleChangeBillingInterval}
                  onChangeRegionBilling={handleChangeRegionBilling}
                  onToggleCancelAtPeriodEnd={handleToggleCancelAtPeriodEnd}
                  onOpenCreateListing={() => handleOpenCreateListing()}
                  onOpenProfile={() => setActiveTab('profile')}
                  onEditListing={handleEditListing}
                  onDuplicateListing={handleDuplicateListing}
                  onBulkUpdateListingStatus={handleBulkUpdateListingStatus}
                  onImportCsvListings={handleImportCsvListings}
                  onAdjustStock={handleAdjustStock}
                  onDeleteCustomListing={handleDeleteCustomListing}
                />
              )}

              {activeTab === 'profile' && activeSeller && (
                <SellerProfileView
                  theme={theme}
                  onChangeTheme={setTheme}
                  sellers={sellers}
                  activeSeller={activeSeller}
                  products={products}
                  savedCount={savedIds.length}
                  settings={sellerSettings}
                  userProfile={userProfile}
                  onboarding={onboarding}
                  subscription={subscription}
                  historyPaused={historyPaused}
                  recentCount={recentlyViewedIds.length}
                  onSelectActiveSeller={(sellerId) =>
                    handleUpdateSettings({ activeSellerId: sellerId })
                  }
                  onUpdateSeller={handleUpdateSeller}
                  onUpdateSettings={handleUpdateSettings}
                  onUpdateUserProfile={handleUpdateUserProfile}
                  onUpdateOnboarding={handleUpdateOnboarding}
                  onOpenOnboarding={handleOpenOnboarding}
                  onOpenBilling={() => {
                    setStudioInitialSection('billing');
                    setActiveTab('seller');
                  }}
                  onTogglePauseHistory={() => setHistoryPaused((prev) => !prev)}
                  onClearRecentHistory={() => setRecentlyViewedIds([])}
                  onOpenSaved={() => setActiveTab('saved')}
                  onOpenStudio={() => {
                    setStudioInitialSection('overview');
                    setActiveTab('seller');
                  }}
                  onResetDemoData={handleResetDemoData}
                  authUserEmail={supabaseUser?.email ?? null}
                />
              )}

              {activeTab === 'create' && (
                <CreateListingView
                  key={editingProduct?.id ?? 'new-listing'}
                  sellers={sellers}
                  defaultSellerId={sellerSettings.activeSellerId}
                  defaultCurrency={sellerSettings.defaultCurrency}
                  autoFillEnabled={sellerSettings.autoFillListings}
                  initialCategoryId={createPresetCategoryId}
                  editingProduct={editingProduct}
                  capacityCheck={createListingCapacity}
                  canScheduleListing={currentEntitlements.scheduledListings}
                  onOpenPlans={() => {
                    setStudioInitialSection('billing');
                    setActiveTab('seller');
                  }}
                  onPublishListing={(listingData, editingProductId) => {
                    handlePublishListing(listingData, editingProductId);
                    const wasEditing = Boolean(editingProductId);
                    setEditingProduct(null);
                    setActiveTab(
                      wasEditing || listingData.listingStatus === 'draft'
                        ? 'seller'
                        : 'marketplace'
                    );
                  }}
                  onCancel={() => {
                    const wasEditing = Boolean(editingProduct);
                    setEditingProduct(null);
                    setActiveTab(wasEditing ? 'seller' : 'marketplace');
                  }}
                />
              )}

              {activeTab === 'saved' && (
                <SavedView
                  products={products}
                  sellers={sellers}
                  savedIds={savedIds}
                  followedSellerIds={followedSellerIds}
                  onToggleSave={handleToggleSave}
                  onToggleFollowSeller={handleToggleFollowSeller}
                  onInspectProduct={handleInspectProduct}
                  onQuickAdd={(product) => handleAddToBag(product)}
                  onExploreMarketplace={() => setActiveTab('marketplace')}
                />
              )}
            </>
          )}
        </div>
      </main>

      <footer className="hidden bg-[#ECECEF] dark:bg-[#0F0F12] md:block">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-4 py-7 text-xs text-[#52525B] dark:text-[#A1A1AA] sm:flex-row sm:items-center sm:px-6 md:py-8">
          <p>© 2026 VYLO Global Marketplace. International makers, goods, property &amp; local listings.</p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => handleSelectTab('marketplace')}
              className="cursor-pointer hover:text-[#111115] dark:hover:text-[#F4F4F5]"
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('categories')}
              className="cursor-pointer hover:text-[#111115] dark:hover:text-[#F4F4F5]"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('inbox')}
              className="cursor-pointer hover:text-[#111115] dark:hover:text-[#F4F4F5]"
            >
              Inbox
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('seller')}
              className="cursor-pointer hover:text-[#111115] dark:hover:text-[#F4F4F5]"
            >
              Seller Studio
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('profile')}
              className="cursor-pointer hover:text-[#111115] dark:hover:text-[#F4F4F5]"
            >
              Profile &amp; Settings
            </button>
            <button
              type="button"
              onClick={() => handleOpenCreateListing()}
              className="cursor-pointer hover:text-[#111115] dark:hover:text-[#F4F4F5]"
            >
              Create Listing
            </button>
          </div>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        unreadInboxCount={unreadInboxCount}
        onSelectTab={handleSelectTab}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-vylo-toast pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 md:bottom-6"
        >
          <div className="rounded-full bg-[#111115] px-4 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur-xl dark:bg-[#1B1B20]/95 dark:text-[#F4F4F5]">
            {toastMessage}
          </div>
        </div>
      )}

      <ProductDetailModal
        product={inspectedProduct}
        allProducts={products}
        seller={inspectedProduct ? sellerMap.get(inspectedProduct.sellerId) : undefined}
        isSaved={inspectedProduct ? savedIds.includes(inspectedProduct.id) : false}
        isFollowingSeller={
          inspectedProduct ? followedSellerIds.includes(inspectedProduct.sellerId) : false
        }
        onClose={() => setInspectedProduct(null)}
        onSelectProduct={handleInspectProduct}
        onToggleSave={handleToggleSave}
        onToggleFollowSeller={handleToggleFollowSeller}
        onAddToBag={handleAddToBag}
        onAddComment={handleAddProductComment}
        onOpenInboxForProduct={handleOpenInboxForProduct}
      />

      <BagDrawer
        isOpen={isBagOpen}
        onClose={() => setIsBagOpen(false)}
        cart={cart}
        products={products}
        recentOrder={recentOrder}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onClearReceipt={() => {
          setRecentOrder(null);
          setIsBagOpen(false);
        }}
      />
    </div>
  );
}
