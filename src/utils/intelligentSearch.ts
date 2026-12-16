import {
  getCategoryBreadcrumbLabels,
  getCategoryById,
  isCategoryMatch,
  searchCategories,
} from '../features/categories/data/categories';
import type { CurrencyCode, ListingCondition } from '../features/categories/types/category';
import type { ParsedSearchIntent, Product, Seller } from '../types';

const LOCATION_HINTS = [
  'kyoto',
  'japan',
  'japanese',
  'berlin',
  'germany',
  'antwerp',
  'belgium',
  'copenhagen',
  'denmark',
  'scandinavian',
  'florence',
  'italy',
  'italian',
  'grasse',
  'france',
  'french',
];

const CONDITION_HINTS: Array<{ match: RegExp; condition: ListingCondition }> = [
  { match: /\bnew with tags\b/, condition: 'New with tags' },
  { match: /\blike new\b/, condition: 'Like new' },
  { match: /\bvintage\b/, condition: 'Vintage' },
];

const STOP_WORDS = new Set([
  'under',
  'below',
  'less',
  'than',
  'over',
  'above',
  'more',
  'from',
  'made',
  'in',
  'for',
  'with',
  'and',
  'the',
  'a',
  'an',
  'best',
  'top',
  'rated',
  'cheap',
  'cheapest',
  'affordable',
  'luxury',
  'items',
  'item',
  'products',
]);

export function parseIntelligentQuery(rawQuery: string): ParsedSearchIntent {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) {
    return { rawQuery, terms: [] };
  }

  let maxPrice: number | undefined;
  let minPrice: number | undefined;
  let freeOnly: boolean | undefined;
  let sortHint: ParsedSearchIntent['sortHint'];

  if (/\b(free|giveaway|\$0)\b/.test(normalized)) {
    freeOnly = true;
    maxPrice = 0;
  }

  const underMatch = normalized.match(/(?:under|below|<|<=|max)\s*[$€£¥]?\s*(\d+)/i);
  if (underMatch) {
    maxPrice = Number(underMatch[1]);
  }

  const overMatch = normalized.match(/(?:over|above|>|>=|min)\s*[$€£¥]?\s*(\d+)/i);
  if (overMatch) {
    minPrice = Number(overMatch[1]);
  }

  if (/\b(cheap|cheapest|budget|lowest|affordable)\b/.test(normalized)) {
    sortHint = 'price-asc';
    if (maxPrice === undefined) maxPrice = 150;
  } else if (/\b(top rated|best|highest rated)\b/.test(normalized)) {
    sortHint = 'rating';
  } else if (/\b(popular|trending|most liked)\b/.test(normalized)) {
    sortHint = 'popular';
  }

  const detectedLocation = LOCATION_HINTS.find((loc) => normalized.includes(loc));
  const detectedCondition = CONDITION_HINTS.find((h) => h.match.test(normalized))?.condition;

  const cleanedForTerms = normalized
    .replace(/(?:under|below|<|<=|max|over|above|>|>=|min)\s*[$€£¥]?\s*\d+/gi, ' ')
    .replace(/[^\w\s-]/g, ' ');

  const terms = cleanedForTerms
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

  // Try matching any non-location term or phrase to our 21-category taxonomy
  let detectedCategoryId: string | undefined;
  const nonLocationQuery = terms
    .filter((t) => t !== detectedLocation)
    .join(' ')
    .trim();

  if (nonLocationQuery) {
    const directMatches = searchCategories(nonLocationQuery, true);
    if (directMatches.length > 0) {
      detectedCategoryId = directMatches[0].id;
    } else {
      for (const term of terms) {
        if (term === detectedLocation) continue;
        const termMatches = searchCategories(term, true);
        if (termMatches.length > 0) {
          detectedCategoryId = termMatches[0].id;
          break;
        }
      }
    }
  }

  return {
    rawQuery,
    maxPrice,
    minPrice,
    freeOnly,
    detectedCategoryId,
    detectedCondition,
    detectedLocation,
    sortHint,
    terms,
  };
}

export function filterAndRankProducts(
  products: Product[],
  sellers: Seller[],
  intent: ParsedSearchIntent,
  selectedCategoryId: string | null,
  options?: {
    condition?: ListingCondition | 'All';
    freeOnly?: boolean;
    includeNonActive?: boolean;
  }
): Product[] {
  const sellerById = new Map(sellers.map((s) => [s.id, s]));

  const filtered = products.filter((product) => {
    if (!options?.includeNonActive && product.listingStatus && product.listingStatus !== 'active') {
      return false;
    }

    if (selectedCategoryId && selectedCategoryId !== 'all') {
      if (!isCategoryMatch(product.categoryId, selectedCategoryId)) {
        return false;
      }
    }

    if (options?.condition && options.condition !== 'All' && product.condition !== options.condition) {
      return false;
    }

    if ((options?.freeOnly || intent.freeOnly) && product.price !== 0) {
      return false;
    }

    if (intent.maxPrice !== undefined && product.price > intent.maxPrice) {
      return false;
    }
    if (intent.minPrice !== undefined && product.price < intent.minPrice) {
      return false;
    }

    if (!intent.rawQuery.trim()) {
      return true;
    }

    const seller = sellerById.get(product.sellerId);
    const breadcrumb = getCategoryBreadcrumbLabels(product.categoryId).join(' ');
    const attributeText = product.attributes
      ? Object.values(product.attributes)
          .flat()
          .filter(Boolean)
          .join(' ')
      : '';

    const haystack = [
      product.title,
      product.category,
      breadcrumb,
      product.condition,
      product.origin,
      product.description,
      attributeText,
      ...product.materials,
      ...product.keywords,
      seller?.name ?? '',
      seller?.city ?? '',
      seller?.country ?? '',
    ]
      .join(' ')
      .toLowerCase();

    if (intent.detectedCategoryId && isCategoryMatch(product.categoryId, intent.detectedCategoryId)) {
      if (intent.detectedLocation) {
        return haystack.includes(intent.detectedLocation);
      }
      return true;
    }

    if (intent.detectedCondition && product.condition === intent.detectedCondition) {
      if (!intent.detectedLocation && intent.terms.length <= 2) {
        return true;
      }
    }

    if (intent.detectedLocation && haystack.includes(intent.detectedLocation)) {
      const nonLocTerms = intent.terms.filter((t) => t !== intent.detectedLocation);
      if (nonLocTerms.length === 0) return true;
      return nonLocTerms.some((term) => haystack.includes(term));
    }

    if (intent.terms.length === 0) {
      return true;
    }

    return intent.terms.some((term) => haystack.includes(term));
  });

  const sorted = [...filtered];
  if (intent.sortHint === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (intent.sortHint === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (intent.sortHint === 'rating') {
    sorted.sort((a, b) => b.rating - a.rating);
  } else if (intent.sortHint === 'popular') {
    sorted.sort((a, b) => b.likes - a.likes);
  }

  return sorted;
}

export interface SuggestedListingDetails {
  categoryId: string;
  categoryLabel: string;
  suggestedPrice: number;
  hasExplicitPrice: boolean;
  suggestedCurrency?: CurrencyCode;
  suggestedCondition: ListingCondition;
  suggestedIsOneTimeSale: boolean;
  suggestedOrigin?: string;
  suggestedMaterials: string[];
  suggestedVariants: string[];
  suggestedKeywords: string[];
  suggestedAttributes: {
    brand?: string;
    color?: string;
    size?: string;
    sizeSystem?: 'Universal' | 'UK' | 'EU' | 'US' | 'JP';
    fit?: string;
    modelName?: string;
    storageCapacity?: string;
    connectivity?: string;
    make?: string;
    vehicleModel?: string;
    year?: number;
    mileageKm?: number;
    propertyType?: string;
    listingMode?: 'For Sale' | 'For Rent';
    bedrooms?: number;
    bathrooms?: number;
    floorAreaSqm?: number;
    furnished?: 'Furnished' | 'Unfurnished' | 'Part-furnished';
    dimensionsCm?: string;
  };
}

const KNOWN_CITIES: Array<{ pattern: RegExp; origin: string; currency?: CurrencyCode }> = [
  { pattern: /\bkyoto\b/i, origin: 'Kyoto, Japan', currency: 'JPY' },
  { pattern: /\btokyo\b/i, origin: 'Tokyo, Japan', currency: 'JPY' },
  { pattern: /\bosaka\b/i, origin: 'Osaka, Japan', currency: 'JPY' },
  { pattern: /\bberlin\b/i, origin: 'Berlin, Germany', currency: 'EUR' },
  { pattern: /\bparis\b/i, origin: 'Paris, France', currency: 'EUR' },
  { pattern: /\blisbon\b/i, origin: 'Lisbon, Portugal', currency: 'EUR' },
  { pattern: /\bantwerp\b/i, origin: 'Antwerp, Belgium', currency: 'EUR' },
  { pattern: /\bflorence\b/i, origin: 'Florence, Italy', currency: 'EUR' },
  { pattern: /\bcopenhagen\b/i, origin: 'Copenhagen, Denmark', currency: 'EUR' },
  { pattern: /\bamsterdam\b/i, origin: 'Amsterdam, Netherlands', currency: 'EUR' },
  { pattern: /\blondon\b/i, origin: 'London, United Kingdom', currency: 'GBP' },
  { pattern: /\bmanchester\b/i, origin: 'Manchester, United Kingdom', currency: 'GBP' },
  { pattern: /\bzurich\b/i, origin: 'Zurich, Switzerland', currency: 'EUR' },
  { pattern: /\bseoul\b/i, origin: 'Seoul, South Korea', currency: 'USD' },
  { pattern: /\bnew york|nyc|brooklyn\b/i, origin: 'New York, USA', currency: 'USD' },
  { pattern: /\blos angeles\b/i, origin: 'Los Angeles, USA', currency: 'USD' },
  { pattern: /\bsan francisco\b/i, origin: 'San Francisco, USA', currency: 'USD' },
];

const KNOWN_COLORS = [
  'Black',
  'White',
  'Cream',
  'Ecru',
  'Oatmeal',
  'Beige',
  'Olive',
  'Green',
  'Sage',
  'Navy',
  'Indigo',
  'Blue',
  'Brown',
  'Espresso',
  'Cognac',
  'Tan',
  'Charcoal',
  'Gray',
  'Silver',
  'Gold',
  'Brass',
  'Walnut',
  'Oak',
  'Burgundy',
];

const KNOWN_BRANDS = [
  'Apple',
  'Sony',
  'Nintendo',
  'Fujifilm',
  'Leica',
  'Canon',
  'Nikon',
  'Polestar',
  'Tesla',
  'Volvo',
  'BMW',
  'Vespa',
  'Honda',
  'Toyota',
  'Nike',
  'Adidas',
  'Patagonia',
  'Carhartt',
  'Barbour',
  'Seiko',
  'Herman Miller',
  'IKEA',
  'Keychron',
  'Sennheiser',
  'Technics',
  'Dyson',
];

export function suggestSellerListingDetails(
  title: string,
  description: string
): SuggestedListingDetails {
  const combined = `${title} ${description}`.trim();
  const text = combined.toLowerCase();

  let categoryId = 'other_misc';
  let suggestedPrice = 65;
  let suggestedMaterials: string[] = [];
  const suggestedAttributes: SuggestedListingDetails['suggestedAttributes'] = {};

  if (/\b(free|giveaway|curbside|no charge)\b/.test(text)) {
    if (/\b(sofa|couch|chair|desk|table|shelf|bookshelf|dresser|bed|furniture)\b/.test(text)) {
      categoryId = 'free_furniture';
    } else if (/\b(book|novel|monograph|magazine|textbook)\b/.test(text)) {
      categoryId = 'free_books';
    } else {
      categoryId = 'free_community_giveaways';
    }
    suggestedPrice = 0;
    suggestedMaterials = ['Pre-owned item'];
  } else if (/\b(apartment|flat|loft|house|condo|room|studio for rent|bedroom|br\b|sqm|m2|m²)\b/.test(text)) {
    const isSale = /\b(for sale|buy|purchase|mortgage|freehold)\b/.test(text);
    categoryId = /\b(house|villa|townhouse)\b/.test(text)
      ? isSale
        ? 'property_houses_for_sale'
        : 'property_houses_for_rent'
      : isSale
        ? 'property_apartments_for_sale'
        : 'property_apartments_for_rent';
    suggestedPrice = isSale ? 380000 : 1650;
    suggestedAttributes.listingMode = isSale ? 'For Sale' : 'For Rent';
    suggestedAttributes.propertyType = /\bhouse\b/.test(text)
      ? 'House'
      : /\bloft\b/.test(text)
        ? 'Loft'
        : /\bstudio\b/.test(text)
          ? 'Studio'
          : 'Apartment';
    const bedMatch = text.match(/(\d+)\s*(?:bed|bedroom|br)\b/);
    if (bedMatch) suggestedAttributes.bedrooms = Number(bedMatch[1]);
    else if (/\bstudio\b/.test(text)) suggestedAttributes.bedrooms = 0;
    const bathMatch = text.match(/(\d+)\s*(?:bath|bathroom|ba)\b/);
    if (bathMatch) suggestedAttributes.bathrooms = Number(bathMatch[1]);
    const areaMatch = text.match(/(\d{2,4})\s*(?:sqm|sq m|m2|m²)/);
    if (areaMatch) suggestedAttributes.floorAreaSqm = Number(areaMatch[1]);
    if (/\bunfurnished\b/.test(text)) suggestedAttributes.furnished = 'Unfurnished';
    else if (/\bpart[- ]?furnished\b/.test(text)) suggestedAttributes.furnished = 'Part-furnished';
    else if (/\bfurnished\b/.test(text)) suggestedAttributes.furnished = 'Furnished';
  } else if (/\b(car|tesla|polestar|volvo|bmw|honda|toyota|sedan|suv|hatchback|motorcycle|scooter|vespa|moped|campervan)\b/.test(text)) {
    const isScooter = /\b(scooter|vespa|moped)\b/.test(text);
    const isMoto = /\b(motorcycle|motorbike|ducati|harley|yamaha)\b/.test(text);
    const isEv = /\b(electric|ev|tesla|polestar|kwh)\b/.test(text);
    categoryId = isScooter
      ? 'vehicles_scooters'
      : isMoto
        ? 'vehicles_motorcycles'
        : isEv
          ? 'vehicles_ev'
          : 'vehicles_cars';
    suggestedPrice = isScooter ? 2200 : isMoto ? 6400 : 19500;
    const yearMatch = combined.match(/\b(19\d{2}|20[0-2]\d)\b/);
    if (yearMatch) suggestedAttributes.year = Number(yearMatch[1]);
    const kmMatch = text.match(/(\d[\d,.]*)\s*(k)?\s*(?:km|kilometers|miles|mi)\b/);
    if (kmMatch) {
      const rawNum = Number(kmMatch[1].replace(/,/g, ''));
      if (!Number.isNaN(rawNum)) {
        suggestedAttributes.mileageKm = Math.round(kmMatch[2] ? rawNum * 1000 : rawNum);
      }
    }
    const carMakes = ['Polestar', 'Tesla', 'Volvo', 'BMW', 'Honda', 'Toyota', 'Vespa', 'Porsche', 'Audi', 'Volkswagen', 'Mazda'];
    const foundMake = carMakes.find((m) => new RegExp(`\\b${m}\\b`, 'i').test(combined));
    if (foundMake) suggestedAttributes.make = foundMake;
  } else if (/\b(sneaker|sneakers|trainer|trainers|boot|boots|loafer|loafers|heel|heels|sandal|sandals|shoe|shoes)\b/.test(text)) {
    categoryId = /\bboots?\b/.test(text)
      ? 'shoes_boots'
      : /\bloafers?\b/.test(text)
        ? 'shoes_loafers'
        : /\b(heels?|sandals?)\b/.test(text)
          ? 'shoes_heels'
          : 'shoes_sneakers';
    suggestedPrice = 140;
    suggestedMaterials = ['Leather & rubber sole'];
  } else if (/\b(jeans|denim|trousers|pants|t-shirt|tee|hoodie|sweater|knit|crewneck|jacket|coat|trench|blazer|dress|skirt|shirt|linen|selvedge|wool)\b/.test(text)) {
    const isWomens = /\b(women|womens|dress|skirt|blouse|slip)\b/.test(text);
    categoryId = /\b(jeans|denim)\b/.test(text)
      ? isWomens
        ? 'fashion_womenswear_bottoms_jeans'
        : 'fashion_menswear_bottoms_jeans'
      : /\b(dress)\b/.test(text)
        ? 'fashion_womenswear_all_in_one_dresses'
        : /\b(t-shirt|tee)\b/.test(text)
          ? isWomens
            ? 'fashion_womenswear_tops_t_shirts'
            : 'fashion_menswear_tops_t_shirts'
          : /\b(sweater|knit|crewneck|jumper)\b/.test(text)
            ? isWomens
              ? 'fashion_womenswear_tops_sweaters'
              : 'fashion_menswear_tops_sweaters'
            : /\b(coat|trench|overcoat|parka)\b/.test(text)
              ? isWomens
                ? 'fashion_womenswear_outerwear_coats'
                : 'fashion_menswear_outerwear_coats'
              : isWomens
                ? 'fashion_womenswear_outerwear_jackets'
                : 'fashion_menswear_outerwear_jackets';
    suggestedPrice = /\b(coat|trench)\b/.test(text) ? 260 : 120;
    suggestedMaterials = /\bdenim|selvedge\b/.test(text)
      ? ['100% Cotton denim']
      : /\bwool|merino|cashmere\b/.test(text)
        ? ['100% Merino wool']
        : ['Organic cotton / linen'];
  } else if (/\b(keyboard|mechanical keyboard|mouse|synth|synthesizer|turntable|record player|audio|speaker|headphone|headphones|earbuds|midi|laptop|macbook|gpu|graphics card|camera|rangefinder|lens|iphone|phone|playstation|xbox|nintendo|switch)\b/.test(text)) {
    categoryId = /\b(laptop|macbook|thinkpad)\b/.test(text)
      ? 'electronics_laptops'
      : /\b(iphone|phone|pixel|smartphone)\b/.test(text)
        ? 'electronics_phones'
        : /\b(camera|rangefinder|fujifilm|leica|lens)\b/.test(text)
          ? 'electronics_cameras'
          : /\b(keyboard|mouse|keycap)\b/.test(text)
            ? 'electronics_keyboards_mice'
            : /\b(headphone|headphones|earbud|earbuds|airpods)\b/.test(text)
              ? 'electronics_headphones'
              : /\b(gpu|graphics card|rtx)\b/.test(text)
                ? 'electronics_graphics_cards'
                : /\b(playstation|xbox|nintendo|switch|console)\b/.test(text)
                  ? 'electronics_gaming'
                  : 'electronics_audio_equipment';
    suggestedPrice = /\b(laptop|macbook|camera|rangefinder)\b/.test(text) ? 850 : 260;
    suggestedMaterials = ['Anodized aluminum', 'Tested & working'];
    const storageMatch = combined.match(/\b(\d+\s*(?:GB|TB))\b/i);
    if (storageMatch) suggestedAttributes.storageCapacity = storageMatch[1].toUpperCase();
    if (/\b(bluetooth|wireless|usb-c)\b/i.test(combined)) {
      suggestedAttributes.connectivity = /\bbluetooth\b/i.test(combined)
        ? 'Wireless / USB-C'
        : 'USB-C';
    }
  } else if (/\b(bicycle|bike|gravel|road bike|mtb|ebike|camping|tent|kettle)\b/.test(text)) {
    categoryId = /\b(bicycle|bike|gravel|mtb)\b/.test(text) ? 'sports_bicycles' : 'sports_camping';
    suggestedPrice = /\b(bicycle|bike)\b/.test(text) ? 950 : 75;
  } else if (/\b(sofa|couch|chair|armchair|table|desk|lamp|light|sconce|mirror|rug|shelf|bookshelf|coffee grinder|espresso|grinder|planter|pot)\b/.test(text)) {
    categoryId = /\b(lamp|light|sconce)\b/.test(text)
      ? 'home_lighting'
      : /\b(sofa|couch)\b/.test(text)
        ? 'home_sofas'
        : /\b(chair|armchair|stool)\b/.test(text)
          ? 'home_chairs'
          : /\b(grinder|espresso|blender|toaster|kettle)\b/.test(text)
            ? 'home_appliances'
            : /\b(planter|pot)\b/.test(text)
              ? 'garden_pots_planters'
              : 'home_tables';
    suggestedPrice = /\b(sofa|chair)\b/.test(text) ? 450 : 210;
    suggestedMaterials = ['Solid wood / brushed metal'];
    const dimMatch = combined.match(/(\d+\s*[x×]\s*\d+(?:\s*[x×]\s*\d+)?\s*(?:cm|mm|in))/i);
    if (dimMatch) suggestedAttributes.dimensionsCm = dimMatch[1];
  } else if (/\b(leather|bag|duffel|weekender|tote|backpack|rucksack|wallet|cardholder|watch|chronograph|ring)\b/.test(text)) {
    categoryId = /\b(backpack|rucksack|daypack)\b/.test(text)
      ? 'bags_backpacks'
      : /\b(wallet|cardholder)\b/.test(text)
        ? 'bags_wallets'
        : /\b(watch|chronograph)\b/.test(text)
          ? 'bags_watches'
          : 'bags_luggage';
    suggestedPrice = /\bwallet\b/.test(text) ? 95 : 260;
    suggestedMaterials = ['Vegetable-tanned leather', 'Solid brass hardware'];
  } else if (/\b(parfum|perfume|fragrance|scent|serum|skincare|candle|cedar|bergamot)\b/.test(text)) {
    categoryId = 'beauty_fragrance';
    suggestedPrice = 110;
    suggestedMaterials = ['Cold-pressed botanicals', 'Recycled glass'];
  } else if (/\b(ceramic|stoneware|pottery|pour-over|carafe|dripper|mug|bowl|vase|painting|print)\b/.test(text)) {
    categoryId = 'art_ceramics_pottery';
    suggestedPrice = 85;
    suggestedMaterials = ['Handcrafted stoneware', 'Natural mineral finish'];
  }

  // Detect explicit price & currency if typed in title/description (e.g. "$180", "€250", "£90", "¥12000")
  let hasExplicitPrice = false;
  let suggestedCurrency: CurrencyCode | undefined;
  const priceMatch = combined.match(/([$€£¥])\s?(\d[\d,]*)/);
  if (priceMatch) {
    const parsedNum = Number(priceMatch[2].replace(/,/g, ''));
    if (!Number.isNaN(parsedNum)) {
      suggestedPrice = parsedNum;
      hasExplicitPrice = true;
    }
    if (priceMatch[1] === '$') suggestedCurrency = 'USD';
    if (priceMatch[1] === '€') suggestedCurrency = 'EUR';
    if (priceMatch[1] === '£') suggestedCurrency = 'GBP';
    if (priceMatch[1] === '¥') suggestedCurrency = 'JPY';
  } else if (/\b(eur|euro)\b/.test(text)) {
    suggestedCurrency = 'EUR';
  } else if (/\b(gbp|pounds)\b/.test(text)) {
    suggestedCurrency = 'GBP';
  } else if (/\b(jpy|yen)\b/.test(text)) {
    suggestedCurrency = 'JPY';
  }

  // Detect condition
  let suggestedCondition: ListingCondition = 'Like new';
  if (/\b(new with tags|nwt|unworn with tags)\b/.test(text)) {
    suggestedCondition = 'New with tags';
  } else if (/\b(brand new|unused|sealed|mint in box|nib)\b/.test(text)) {
    suggestedCondition = 'New';
  } else if (/\b(vintage|196\d|197\d|198\d|199\d|antique|retro)\b/.test(text)) {
    suggestedCondition = 'Vintage';
  } else if (/\b(fair|worn|scuffs|patina|needs repair|project)\b/.test(text)) {
    suggestedCondition = 'Fair';
  } else if (/\b(good condition|gently used|used|pre-owned|owned)\b/.test(text)) {
    suggestedCondition = 'Good';
  }

  // Detect city/location
  let suggestedOrigin: string | undefined;
  for (const cityEntry of KNOWN_CITIES) {
    if (cityEntry.pattern.test(combined)) {
      suggestedOrigin = cityEntry.origin;
      if (!suggestedCurrency && cityEntry.currency) {
        suggestedCurrency = cityEntry.currency;
      }
      break;
    }
  }

  // Detect brand, color, size
  const foundBrand = KNOWN_BRANDS.find((b) => new RegExp(`\\b${b}\\b`, 'i').test(combined));
  if (foundBrand) suggestedAttributes.brand = foundBrand;

  const foundColor = KNOWN_COLORS.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(combined));
  if (foundColor) suggestedAttributes.color = foundColor;

  const sizeSysMatch = combined.match(/\b(UK|EU|US|JP)\s*(\d{1,2}(?:\.\d)?|[XS|S|M|L|XL]{1,3})\b/i);
  if (sizeSysMatch) {
    suggestedAttributes.sizeSystem = sizeSysMatch[1].toUpperCase() as 'UK' | 'EU' | 'US' | 'JP';
    suggestedAttributes.size = `${sizeSysMatch[1].toUpperCase()} ${sizeSysMatch[2].toUpperCase()}`;
  } else {
    const letterSize = combined.match(/\bsize\s+(XS|S|M|L|XL|XXL)\b/i);
    if (letterSize) {
      suggestedAttributes.sizeSystem = 'Universal';
      suggestedAttributes.size = letterSize[1].toUpperCase();
    }
  }

  const rawWords = text
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(w));
  const suggestedKeywords = Array.from(new Set(rawWords)).slice(0, 6);
  const categoryLabel = getCategoryById(categoryId)?.label ?? 'Other & Miscellaneous';
  const suggestedVariants = suggestedAttributes.size ? [suggestedAttributes.size] : ['Standard'];

  const suggestedIsOneTimeSale =
    /\b(one[- ]?time sale|one of a kind|1 of 1|1-of-1|no restock|no restocks|won'?t restock|never restock(?:ing)?|reocc?urring stock|final piece|only one)\b/i.test(
      combined
    );

  return {
    categoryId,
    categoryLabel,
    suggestedPrice,
    hasExplicitPrice,
    suggestedCurrency,
    suggestedCondition,
    suggestedIsOneTimeSale,
    suggestedOrigin,
    suggestedMaterials,
    suggestedVariants,
    suggestedKeywords,
    suggestedAttributes,
  };
}
