import type {
  CurrencyCode,
  ListingAttributes,
  ListingCondition,
  ListingStatus,
} from './features/categories/types/category';

export type { CurrencyCode, ListingAttributes, ListingCondition, ListingStatus };

export interface ProductImage {
  id: string;
  /** Optimized display URL (WebP derivative or bundled asset) */
  url: string;
  /** Compact thumbnail URL for cards and gallery strips */
  thumbnailUrl: string;
  /** Canonical object path (e.g. listing-images/{userId}/{listingId}/image-1.webp) */
  storagePath?: string;
  /** Seller ID owning this image for authorization checks */
  ownerId: string;
  width?: number;
  height?: number;
  alt?: string;
  isPrimary?: boolean;
  sourceType: 'local-preview' | 'preset';
}

export type SellerType = 'individual' | 'registered_business' | 'independent_brand';

export interface Seller {
  id: string;
  name: string;
  handle: string;
  city: string;
  country: string;
  specialty: string;
  rating: number;
  reviewCount: number;
  followers: number;
  verifiedSince: string;
  bio: string;
  sellerType?: SellerType;
  primaryCategoryId?: string;
  logoUrl?: string;
  bannerUrl?: string;
}

export interface ProductComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  /** Legacy display label / fallback */
  category: string;
  /** Stable taxonomy identifier from src/features/categories */
  categoryId: string;
  price: number;
  currency: CurrencyCode;
  condition: ListingCondition;
  listingStatus: ListingStatus;
  sellerId: string;
  origin: string;
  materials: string[];
  variants: string[];
  stock: number;
  isOneTimeSale?: boolean;
  scheduledPublishAt?: string;
  promotionLabel?: 'Sponsored';
  rating: number;
  likes: number;
  statusTag?: 'Limited Run' | 'In Stock' | 'New Drop' | 'Free Pickup' | 'For Rent' | 'For Sale' | 'Sold' | 'One-Time Sale';
  /** Cover image URL synced with images[0]?.url */
  image: string;
  /** Ordered gallery of up to 10 product photos; index 0 is the cover photo */
  images?: ProductImage[];
  description: string;
  keywords: string[];
  attributes?: ListingAttributes;
  comments: ProductComment[];
}

export type InboxRole = 'buying' | 'selling';
export type InboxRoleFilter = 'all' | InboxRole;
export type InboxStatusFilter = 'all' | 'unread' | 'offers' | 'meetup' | 'archived';

export interface InboxOffer {
  amount: number;
  currency: CurrencyCode;
  status: 'pending' | 'accepted' | 'declined';
}

export interface InboxMessage {
  id: string;
  sender: 'me' | 'them';
  senderName: string;
  text: string;
  timestamp: string;
  offer?: InboxOffer;
}

export interface InboxThread {
  id: string;
  role: InboxRole;
  productId: string;
  participantId: string;
  participantName: string;
  /** Participant's personal profile photo, never the listing cover image. */
  participantAvatarUrl?: string;
  participantHandle?: string;
  participantCity: string;
  unread: boolean;
  archived: boolean;
  hasMeetup?: boolean;
  meetupNote?: string;
  updatedAt: string;
  messages: InboxMessage[];
}

export interface SocialPost {
  id: string;
  sellerId: string;
  productId: string;
  headline: string;
  caption: string;
  postedAt: string;
  likes: number;
  saves: number;
  comments: ProductComment[];
}

export interface CartItem {
  productId: string;
  variant: string;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  shippingCity: string;
  marketRegion: 'US' | 'UK' | 'EU' | 'Japan';
  reservationType: 'Inquiry Reservation';
  items: Array<{
    productId: string;
    title: string;
    variant: string;
    quantity: number;
    unitPrice: number;
  }>;
  subtotal: number;
  shipping: number;
  total: number;
}

export interface ParsedSearchIntent {
  rawQuery: string;
  maxPrice?: number;
  minPrice?: number;
  freeOnly?: boolean;
  detectedCategoryId?: string;
  detectedCondition?: ListingCondition;
  detectedLocation?: string;
  sortHint?: 'price-asc' | 'price-desc' | 'rating' | 'popular';
  terms: string[];
}

export type ThemeMode = 'dark' | 'light';

export interface SellerSettings {
  activeSellerId: string;
  defaultCurrency: CurrencyCode;
  autoFillListings: boolean;
  offerAlerts: boolean;
  messageNotifications: boolean;
  showOneTimeBadges: boolean;
  localPickupEnabled: boolean;
}

export type AccountIntent = 'shopping' | 'selling' | 'both';

export type OnboardingStepId =
  | 'welcome'
  | 'intent'
  | 'interests'
  | 'profile'
  | 'seller'
  | 'membership'
  | 'complete';

export interface UserProfile {
  displayName: string;
  username: string;
  avatarUrl?: string;
  country: string;
  countryCode: string;
  language: string;
  currency: string;
}

export interface OnboardingState {
  status: 'not_started' | 'in_progress' | 'completed';
  currentStep: OnboardingStepId;
  completedSteps: OnboardingStepId[];
  skippedSteps: OnboardingStepId[];
  intent: AccountIntent;
  interestCategoryIds: string[];
  sellerType: SellerType;
  storeName: string;
  storeDescription: string;
  storeLogoUrl?: string;
  storeCategoryId: string;
  storeLocation: string;
  storeBannerUrl?: string;
  selectedPlanId: 'free' | 'plus' | 'business' | 'enterprise';
  updatedAt: string;
}

