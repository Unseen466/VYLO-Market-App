export type CategorySafetyPolicy =
  | 'allowed'
  | 'compliance_note'
  | 'restricted_review';

export type CategoryAttributeSchemaId =
  | 'general'
  | 'fashion'
  | 'electronics'
  | 'property'
  | 'vehicles'
  | 'furniture';

export type InternationalSizeSystem = 'UK' | 'EU' | 'US' | 'JP' | 'Universal';

export type ListingCondition =
  | 'New with tags'
  | 'New'
  | 'Like new'
  | 'Good'
  | 'Fair'
  | 'Vintage';

export type ListingStatus = 'active' | 'draft' | 'sold';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY';

export interface CategoryNode {
  /** Stable snake_case identifier decoupled from display labels for i18n */
  id: string;
  /** Default English display label */
  label: string;
  /** Parent category ID, or null for root top-level categories */
  parentId: string | null;
  /** Optional grouping label when rendering deep fashion branches */
  branchGroup?: string;
  /** Search terms & international synonyms */
  keywords: string[];
  /** Controls which structured attribute fields appear on listing creation/detail */
  attributeSchema?: CategoryAttributeSchemaId;
  /** Whether category accepts new listings today */
  active: boolean;
  /** Safety/regulatory classification */
  safetyPolicy: CategorySafetyPolicy;
  /** Optional compliance or anti-dumping guidance shown to sellers */
  policyNotice?: string;
  /** True for Property & Housing where sale/rent & property specs replace cart shipping */
  isProperty?: boolean;
  /** True for Free Stuff ($0 local/community giveaways) */
  isFreeCategory?: boolean;
  /** Display priority among top-level categories */
  featuredOrder?: number;
}

export interface ProhibitedCategoryPolicy {
  id: string;
  label: string;
  reason: string;
  blockedKeywords: string[];
}

export interface ListingAttributes {
  // Fashion & Footwear & Bags
  brand?: string;
  size?: string;
  sizeSystem?: InternationalSizeSystem;
  color?: string;
  material?: string;
  fit?: string;
  department?: string;
  styleTags?: string[];
  // Electronics
  modelName?: string;
  storageCapacity?: string;
  connectivity?: string;
  warrantyStatus?: string;
  // Vehicles
  make?: string;
  vehicleModel?: string;
  year?: number;
  mileageKm?: number;
  fuelType?: string;
  // Property & Housing
  propertyType?: string;
  listingMode?: 'For Sale' | 'For Rent';
  bedrooms?: number;
  bathrooms?: number;
  floorAreaSqm?: number;
  furnished?: 'Furnished' | 'Unfurnished' | 'Part-furnished';
  // Furniture / Home
  dimensionsCm?: string;
}
