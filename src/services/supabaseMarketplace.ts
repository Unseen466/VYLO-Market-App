import { normalizeStoredProduct } from '../data/marketplace';
import type { SellerSubscriptionRecord } from '../features/membership';
import { supabase } from '../lib/supabase';
import type {
  InboxThread,
  OnboardingState,
  OrderRecord,
  Product,
  Seller,
  SellerSettings,
  ThemeMode,
  UserProfile,
} from '../types';

interface SellerRow {
  id: string;
  owner_id?: string | null;
  name: string;
  handle: string;
  city: string;
  country: string;
  specialty: string;
  rating: number;
  review_count: number;
  followers: number;
  verified_since: string;
  bio: string;
}

interface ProductRow {
  id: string;
  sku: string;
  title: string;
  category: string;
  category_id: string;
  price: number;
  currency: Product['currency'];
  condition: Product['condition'];
  listing_status: Product['listingStatus'];
  seller_id: string;
  owner_id?: string | null;
  origin: string;
  materials: Product['materials'];
  variants: Product['variants'];
  stock: number;
  is_one_time_sale?: boolean | null;
  rating: number;
  likes: number;
  status_tag?: Product['statusTag'] | null;
  image: string;
  images?: Product['images'] | null;
  description: string;
  keywords: Product['keywords'];
  attributes?: Product['attributes'] | null;
  comments: Product['comments'];
}

interface OrderRow {
  id: string;
  user_id?: string | null;
  created_at: string;
  customer_name: string;
  shipping_city: string;
  market_region: OrderRecord['marketRegion'];
  reservation_type: OrderRecord['reservationType'];
  items: OrderRecord['items'];
  subtotal: number;
  shipping: number;
  total: number;
}

interface InboxThreadRow {
  id: string;
  user_id: string;
  role: InboxThread['role'];
  product_id: string;
  participant_id: string;
  participant_name: string;
  participant_handle?: string | null;
  participant_city: string;
  unread: boolean;
  archived: boolean;
  has_meetup?: boolean | null;
  meetup_note?: string | null;
  updated_at: string;
  messages: InboxThread['messages'];
}

interface UserPreferencesRow {
  user_id: string;
  theme: ThemeMode;
  seller_settings: Partial<SellerSettings>;
  recently_viewed_ids: string[];
  history_paused: boolean;
}

interface UserProfileRow {
  user_id: string;
  display_name: string;
  username: string;
  avatar_url?: string | null;
  country: string;
  country_code: string;
  language: string;
  currency: string;
}

interface OnboardingStateRow {
  user_id: string;
  status: OnboardingState['status'];
  current_step: OnboardingState['currentStep'];
  completed_steps: OnboardingState['completedSteps'];
  skipped_steps: OnboardingState['skippedSteps'];
  intent: OnboardingState['intent'];
  interest_category_ids: string[];
  seller_type: OnboardingState['sellerType'];
  store_name: string;
  store_description: string;
  store_logo_url?: string | null;
  store_category_id: string;
  store_location: string;
  store_banner_url?: string | null;
  selected_plan_id: OnboardingState['selectedPlanId'];
  updated_at: string;
}

interface SellerSubscriptionRow {
  user_id: string;
  tier_id: SellerSubscriptionRecord['tierId'];
  billing_interval: SellerSubscriptionRecord['billingInterval'];
  status: SellerSubscriptionRecord['status'];
  currency: SellerSubscriptionRecord['currency'];
  country_code: string;
  provider_id: SellerSubscriptionRecord['providerId'];
  current_period_start: string;
  current_period_end?: string | null;
  cancel_at_period_end: boolean;
  payment_method_summary?: string | null;
  billing_history: SellerSubscriptionRecord['billingHistory'];
}

function rowToSeller(row: SellerRow): Seller {
  return {
    id: row.id,
    name: row.name,
    handle: row.handle,
    city: row.city,
    country: row.country,
    specialty: row.specialty,
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    followers: Number(row.followers),
    verifiedSince: row.verified_since,
    bio: row.bio,
  };
}

function sellerToRow(seller: Seller, ownerId?: string): SellerRow {
  return {
    id: seller.id,
    ...(ownerId ? { owner_id: ownerId } : {}),
    name: seller.name,
    handle: seller.handle,
    city: seller.city,
    country: seller.country,
    specialty: seller.specialty,
    rating: seller.rating,
    review_count: seller.reviewCount,
    followers: seller.followers,
    verified_since: seller.verifiedSince,
    bio: seller.bio,
  };
}

function rowToProduct(row: ProductRow): Product {
  return normalizeStoredProduct({
    id: row.id,
    sku: row.sku,
    title: row.title,
    category: row.category,
    categoryId: row.category_id,
    price: Number(row.price),
    currency: row.currency,
    condition: row.condition,
    listingStatus: row.listing_status,
    sellerId: row.seller_id,
    origin: row.origin,
    materials: Array.isArray(row.materials) ? row.materials : [],
    variants: Array.isArray(row.variants) ? row.variants : ['Standard'],
    stock: Number(row.stock),
    isOneTimeSale: Boolean(row.is_one_time_sale),
    rating: Number(row.rating),
    likes: Number(row.likes),
    statusTag: row.status_tag ?? undefined,
    image: row.image,
    images: Array.isArray(row.images) ? row.images : undefined,
    description: row.description,
    keywords: Array.isArray(row.keywords) ? row.keywords : [],
    attributes: row.attributes ?? undefined,
    comments: Array.isArray(row.comments) ? row.comments : [],
  });
}

function productToRow(product: Product, ownerId?: string): ProductRow {
  return {
    id: product.id,
    sku: product.sku,
    title: product.title,
    category: product.category,
    category_id: product.categoryId,
    price: product.price,
    currency: product.currency,
    condition: product.condition,
    listing_status: product.listingStatus,
    seller_id: product.sellerId,
    ...(ownerId ? { owner_id: ownerId } : {}),
    origin: product.origin,
    materials: product.materials,
    variants: product.variants,
    stock: product.stock,
    is_one_time_sale: Boolean(product.isOneTimeSale),
    rating: product.rating,
    likes: product.likes,
    status_tag: product.statusTag ?? null,
    image: product.image,
    images: product.images ?? [],
    description: product.description,
    keywords: product.keywords,
    attributes: product.attributes ?? {},
    comments: product.comments,
  };
}

function rowToOrder(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    createdAt: row.created_at,
    customerName: row.customer_name,
    shippingCity: row.shipping_city,
    marketRegion: row.market_region,
    reservationType: row.reservation_type,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal),
    shipping: Number(row.shipping),
    total: Number(row.total),
  };
}

function orderToRow(order: OrderRecord, userId?: string): OrderRow {
  return {
    id: order.id,
    ...(userId ? { user_id: userId } : {}),
    created_at: order.createdAt,
    customer_name: order.customerName,
    shipping_city: order.shippingCity,
    market_region: order.marketRegion,
    reservation_type: order.reservationType,
    items: order.items,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
  };
}

function rowToThread(row: InboxThreadRow): InboxThread {
  return {
    id: row.id,
    role: row.role,
    productId: row.product_id,
    participantId: row.participant_id,
    participantName: row.participant_name,
    participantHandle: row.participant_handle ?? undefined,
    participantCity: row.participant_city,
    unread: row.unread,
    archived: row.archived,
    hasMeetup: Boolean(row.has_meetup),
    meetupNote: row.meetup_note ?? undefined,
    updatedAt: row.updated_at,
    messages: Array.isArray(row.messages) ? row.messages : [],
  };
}

function threadToRow(thread: InboxThread, userId: string): InboxThreadRow {
  return {
    id: thread.id,
    user_id: userId,
    role: thread.role,
    product_id: thread.productId,
    participant_id: thread.participantId,
    participant_name: thread.participantName,
    participant_handle: thread.participantHandle ?? null,
    participant_city: thread.participantCity,
    unread: thread.unread,
    archived: thread.archived,
    has_meetup: Boolean(thread.hasMeetup),
    meetup_note: thread.meetupNote ?? null,
    updated_at: thread.updatedAt,
    messages: thread.messages,
  };
}

export async function fetchSupabasePublicCatalog(): Promise<{
  sellers: Seller[];
  products: Product[];
} | null> {
  if (!supabase) return null;
  try {
    const [sellersRes, productsRes] = await Promise.all([
      supabase.from('sellers').select('*'),
      supabase.from('products').select('*').order('created_at', { ascending: false }),
    ]);
    if (sellersRes.error || productsRes.error) {
      return null;
    }
    return {
      sellers: (sellersRes.data as SellerRow[]).map(rowToSeller),
      products: (productsRes.data as ProductRow[]).map(rowToProduct),
    };
  } catch {
    return null;
  }
}

export async function fetchSupabaseUserState(userId: string): Promise<{
  savedIds?: string[];
  followedSellerIds?: string[];
  orders?: OrderRecord[];
  inboxThreads?: InboxThread[];
  preferences?: Partial<UserPreferencesRow>;
  userProfile?: UserProfile;
  onboarding?: OnboardingState;
  subscription?: SellerSubscriptionRecord;
} | null> {
  if (!supabase) return null;
  try {
    const [
      savedRes,
      followedRes,
      ordersRes,
      inboxRes,
      prefRes,
      profileRes,
      onboardingRes,
      subscriptionRes,
    ] = await Promise.all([
      supabase.from('saved_items').select('product_id').eq('user_id', userId),
      supabase.from('followed_sellers').select('seller_id').eq('user_id', userId),
      supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase.from('inbox_threads').select('*').eq('user_id', userId),
      supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('onboarding_states').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('seller_subscriptions').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    const profileRow = !profileRes.error ? (profileRes.data as UserProfileRow | null) : null;
    const onboardingRow = !onboardingRes.error
      ? (onboardingRes.data as OnboardingStateRow | null)
      : null;
    const subRow = !subscriptionRes.error
      ? (subscriptionRes.data as SellerSubscriptionRow | null)
      : null;

    return {
      savedIds: !savedRes.error && savedRes.data
        ? savedRes.data.map((r: { product_id: string }) => r.product_id)
        : undefined,
      followedSellerIds: !followedRes.error && followedRes.data
        ? followedRes.data.map((r: { seller_id: string }) => r.seller_id)
        : undefined,
      orders: !ordersRes.error && ordersRes.data
        ? (ordersRes.data as OrderRow[]).map(rowToOrder)
        : undefined,
      inboxThreads: !inboxRes.error && inboxRes.data
        ? (inboxRes.data as InboxThreadRow[]).map(rowToThread)
        : undefined,
      preferences: !prefRes.error && prefRes.data
        ? (prefRes.data as UserPreferencesRow)
        : undefined,
      userProfile: profileRow
        ? {
            displayName: profileRow.display_name,
            username: profileRow.username,
            avatarUrl: profileRow.avatar_url ?? undefined,
            country: profileRow.country,
            countryCode: profileRow.country_code,
            language: profileRow.language,
            currency: profileRow.currency,
          }
        : undefined,
      onboarding: onboardingRow
        ? {
            status: onboardingRow.status,
            currentStep: onboardingRow.current_step,
            completedSteps: Array.isArray(onboardingRow.completed_steps)
              ? onboardingRow.completed_steps
              : [],
            skippedSteps: Array.isArray(onboardingRow.skipped_steps)
              ? onboardingRow.skipped_steps
              : [],
            intent: onboardingRow.intent,
            interestCategoryIds: Array.isArray(onboardingRow.interest_category_ids)
              ? onboardingRow.interest_category_ids
              : [],
            sellerType: onboardingRow.seller_type,
            storeName: onboardingRow.store_name,
            storeDescription: onboardingRow.store_description,
            storeLogoUrl: onboardingRow.store_logo_url ?? undefined,
            storeCategoryId: onboardingRow.store_category_id,
            storeLocation: onboardingRow.store_location,
            storeBannerUrl: onboardingRow.store_banner_url ?? undefined,
            selectedPlanId: onboardingRow.selected_plan_id,
            updatedAt: onboardingRow.updated_at,
          }
        : undefined,
      subscription: subRow
        ? {
            tierId: subRow.tier_id,
            billingInterval: subRow.billing_interval,
            status: subRow.status,
            currency: subRow.currency,
            countryCode: subRow.country_code,
            providerId: subRow.provider_id,
            currentPeriodStart: subRow.current_period_start,
            currentPeriodEnd: subRow.current_period_end ?? null,
            cancelAtPeriodEnd: Boolean(subRow.cancel_at_period_end),
            paymentMethodSummary: subRow.payment_method_summary ?? null,
            billingHistory: Array.isArray(subRow.billing_history) ? subRow.billing_history : [],
          }
        : undefined,
    };
  } catch {
    return null;
  }
}

export async function upsertSupabaseSeller(seller: Seller, userId?: string): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('sellers').upsert(sellerToRow(seller, userId), { onConflict: 'id' });
  } catch {
    // Graceful no-op if table isn't provisioned yet
  }
}

export async function upsertSupabaseProduct(product: Product, userId?: string): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('products').upsert(productToRow(product, userId), { onConflict: 'id' });
  } catch {
    // Graceful no-op
  }
}

export async function deleteSupabaseProduct(productId: string, userId?: string): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('products').delete().eq('id', productId).eq('owner_id', userId);
  } catch {
    // Graceful no-op
  }
}

export async function syncSupabaseSavedItem(
  userId: string | undefined,
  productId: string,
  shouldSave: boolean
): Promise<void> {
  if (!supabase || !userId) return;
  try {
    if (shouldSave) {
      await supabase
        .from('saved_items')
        .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' });
    } else {
      await supabase
        .from('saved_items')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);
    }
  } catch {
    // Graceful no-op
  }
}

export async function syncSupabaseFollowedSeller(
  userId: string | undefined,
  sellerId: string,
  shouldFollow: boolean
): Promise<void> {
  if (!supabase || !userId) return;
  try {
    if (shouldFollow) {
      await supabase
        .from('followed_sellers')
        .upsert({ user_id: userId, seller_id: sellerId }, { onConflict: 'user_id,seller_id' });
    } else {
      await supabase
        .from('followed_sellers')
        .delete()
        .eq('user_id', userId)
        .eq('seller_id', sellerId);
    }
  } catch {
    // Graceful no-op
  }
}

export async function insertSupabaseOrder(order: OrderRecord, userId?: string): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('orders').upsert(orderToRow(order, userId), { onConflict: 'id' });
  } catch {
    // Graceful no-op
  }
}

export async function upsertSupabaseInboxThread(
  thread: InboxThread,
  userId?: string
): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase
      .from('inbox_threads')
      .upsert(threadToRow(thread, userId), { onConflict: 'id' });
  } catch {
    // Graceful no-op
  }
}

export async function upsertSupabasePreferences(
  userId: string | undefined,
  prefs: {
    theme: ThemeMode;
    sellerSettings: SellerSettings;
    recentlyViewedIds: string[];
    historyPaused: boolean;
  }
): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('user_preferences').upsert(
      {
        user_id: userId,
        theme: prefs.theme,
        seller_settings: prefs.sellerSettings,
        recently_viewed_ids: prefs.recentlyViewedIds,
        history_paused: prefs.historyPaused,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Graceful no-op
  }
}

export async function upsertSupabaseUserProfile(
  userId: string | undefined,
  profile: UserProfile
): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('user_profiles').upsert(
      {
        user_id: userId,
        display_name: profile.displayName,
        username: profile.username,
        avatar_url: profile.avatarUrl ?? null,
        country: profile.country,
        country_code: profile.countryCode,
        language: profile.language,
        currency: profile.currency,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Graceful no-op
  }
}

export async function upsertSupabaseOnboardingState(
  userId: string | undefined,
  onboarding: OnboardingState
): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('onboarding_states').upsert(
      {
        user_id: userId,
        status: onboarding.status,
        current_step: onboarding.currentStep,
        completed_steps: onboarding.completedSteps,
        skipped_steps: onboarding.skippedSteps,
        intent: onboarding.intent,
        interest_category_ids: onboarding.interestCategoryIds,
        seller_type: onboarding.sellerType,
        store_name: onboarding.storeName,
        store_description: onboarding.storeDescription,
        store_logo_url: onboarding.storeLogoUrl ?? null,
        store_category_id: onboarding.storeCategoryId,
        store_location: onboarding.storeLocation,
        store_banner_url: onboarding.storeBannerUrl ?? null,
        selected_plan_id: onboarding.selectedPlanId,
        updated_at: onboarding.updatedAt,
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Graceful no-op
  }
}

export async function upsertSupabaseSubscription(
  userId: string | undefined,
  subscription: SellerSubscriptionRecord
): Promise<void> {
  if (!supabase || !userId) return;
  try {
    await supabase.from('seller_subscriptions').upsert(
      {
        user_id: userId,
        tier_id: subscription.tierId,
        billing_interval: subscription.billingInterval,
        status: subscription.status,
        currency: subscription.currency,
        country_code: subscription.countryCode,
        provider_id: subscription.providerId,
        current_period_start: subscription.currentPeriodStart,
        current_period_end: subscription.currentPeriodEnd,
        cancel_at_period_end: subscription.cancelAtPeriodEnd,
        payment_method_summary: subscription.paymentMethodSummary,
        billing_history: subscription.billingHistory,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Graceful no-op
  }
}
