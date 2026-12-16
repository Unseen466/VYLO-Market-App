import type { CategoryNode, InternationalSizeSystem } from '../types/category';

export const INTERNATIONAL_SIZE_OPTIONS: Record<InternationalSizeSystem, string[]> = {
  Universal: ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'],
  UK: ['UK 4', 'UK 6', 'UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'UK 7', 'UK 8.5', 'UK 9', 'UK 10.5'],
  EU: ['EU 34', 'EU 36', 'EU 38', 'EU 40', 'EU 42', 'EU 44', 'EU 46', 'EU 48', 'EU 50', 'EU 52'],
  US: ['US 0', 'US 2', 'US 4', 'US 6', 'US 8', 'US 10', 'US 12', 'US 8.5', 'US 9.5', 'US 10.5'],
  JP: ['JP S', 'JP M', 'JP L', 'JP LL', '24.5 cm', '26.0 cm', '27.5 cm', '28.5 cm'],
};

const GARMENT_TOP_TYPES: Array<{ suffix: string; label: string; keywords: string[] }> = [
  { suffix: 't_shirts', label: 'T-shirts', keywords: ['tee', 't-shirt', 'cotton tee'] },
  { suffix: 'shirts', label: 'Shirts', keywords: ['button down', 'oxford', 'linen shirt'] },
  { suffix: 'tops', label: 'Tops', keywords: ['top', 'camisole', 'knit top'] },
  { suffix: 'blouses', label: 'Blouses', keywords: ['blouse', 'silk blouse'] },
  { suffix: 'hoodies', label: 'Hoodies', keywords: ['hoodie', 'fleece', 'pullover'] },
  { suffix: 'sweatshirts', label: 'Sweatshirts', keywords: ['sweatshirt', 'crewneck'] },
  { suffix: 'sweaters', label: 'Sweaters', keywords: ['sweater', 'knitwear', 'jumper', 'wool'] },
  { suffix: 'cardigans', label: 'Cardigans', keywords: ['cardigan', 'knit'] },
];

const GARMENT_OUTERWEAR_TYPES: Array<{ suffix: string; label: string; keywords: string[] }> = [
  { suffix: 'jackets', label: 'Jackets', keywords: ['jacket', 'chore coat', 'bomber', 'denim jacket'] },
  { suffix: 'coats', label: 'Coats', keywords: ['coat', 'trench', 'overcoat', 'parka'] },
];

const GARMENT_BOTTOM_TYPES: Array<{ suffix: string; label: string; keywords: string[] }> = [
  { suffix: 'jeans', label: 'Jeans', keywords: ['jeans', 'denim', 'selvedge'] },
  { suffix: 'trousers', label: 'Trousers', keywords: ['trousers', 'pants', 'chinos', 'slacks'] },
  { suffix: 'shorts', label: 'Shorts', keywords: ['shorts', 'linen shorts'] },
  { suffix: 'leggings', label: 'Leggings', keywords: ['leggings', 'tights'] },
  { suffix: 'skirts', label: 'Skirts', keywords: ['skirt', 'midi skirt', 'pleated skirt'] },
];

const GARMENT_FULL_TYPES: Array<{ suffix: string; label: string; keywords: string[] }> = [
  { suffix: 'dresses', label: 'Dresses', keywords: ['dress', 'slip dress', 'midi dress'] },
  { suffix: 'jumpsuits', label: 'Jumpsuits', keywords: ['jumpsuit', 'romper', 'boiler suit'] },
  { suffix: 'suits', label: 'Suits', keywords: ['suit', 'tailoring', 'blazer'] },
  { suffix: 'tracksuits', label: 'Tracksuits', keywords: ['tracksuit', 'matching set'] },
];

function buildDepartmentBranches(
  deptId: string,
  deptKeyword: string,
  options: { includeBlousesAndDresses: boolean; includeFootwearBranch?: boolean }
): CategoryNode[] {
  const nodes: CategoryNode[] = [
    {
      id: `${deptId}_tops`,
      label: 'Tops',
      parentId: deptId,
      keywords: [deptKeyword, 'tops', 'shirts', 'knitwear'],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    },
    {
      id: `${deptId}_outerwear`,
      label: 'Outerwear',
      parentId: deptId,
      keywords: [deptKeyword, 'outerwear', 'jackets', 'coats'],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    },
    {
      id: `${deptId}_bottoms`,
      label: 'Bottoms',
      parentId: deptId,
      keywords: [deptKeyword, 'bottoms', 'jeans', 'trousers'],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    },
    {
      id: `${deptId}_all_in_one`,
      label: 'Dresses, Suits & Sets',
      parentId: deptId,
      keywords: [deptKeyword, 'dresses', 'suits', 'sets'],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    },
  ];

  for (const item of GARMENT_TOP_TYPES) {
    if (!options.includeBlousesAndDresses && item.suffix === 'blouses') continue;
    nodes.push({
      id: `${deptId}_tops_${item.suffix}`,
      label: item.label,
      parentId: `${deptId}_tops`,
      keywords: [deptKeyword, 'tops', ...item.keywords],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    });
  }

  for (const item of GARMENT_OUTERWEAR_TYPES) {
    nodes.push({
      id: `${deptId}_outerwear_${item.suffix}`,
      label: item.label,
      parentId: `${deptId}_outerwear`,
      keywords: [deptKeyword, 'outerwear', ...item.keywords],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    });
  }

  for (const item of GARMENT_BOTTOM_TYPES) {
    if (!options.includeBlousesAndDresses && item.suffix === 'skirts') continue;
    nodes.push({
      id: `${deptId}_bottoms_${item.suffix}`,
      label: item.label,
      parentId: `${deptId}_bottoms`,
      keywords: [deptKeyword, 'bottoms', ...item.keywords],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    });
  }

  for (const item of GARMENT_FULL_TYPES) {
    if (!options.includeBlousesAndDresses && (item.suffix === 'dresses' || item.suffix === 'jumpsuits')) continue;
    nodes.push({
      id: `${deptId}_all_in_one_${item.suffix}`,
      label: item.label,
      parentId: `${deptId}_all_in_one`,
      keywords: [deptKeyword, ...item.keywords],
      attributeSchema: 'fashion',
      active: true,
      safetyPolicy: 'allowed',
    });
  }

  if (options.includeFootwearBranch) {
    nodes.push(
      {
        id: `${deptId}_footwear`,
        label: 'Footwear',
        parentId: deptId,
        keywords: [deptKeyword, 'footwear', 'shoes'],
        attributeSchema: 'fashion',
        active: true,
        safetyPolicy: 'allowed',
      },
      {
        id: `${deptId}_footwear_sneakers`,
        label: 'Sneakers',
        parentId: `${deptId}_footwear`,
        keywords: [deptKeyword, 'footwear', 'sneakers', 'trainers'],
        attributeSchema: 'fashion',
        active: true,
        safetyPolicy: 'allowed',
      },
      {
        id: `${deptId}_footwear_boots`,
        label: 'Boots',
        parentId: `${deptId}_footwear`,
        keywords: [deptKeyword, 'footwear', 'boots', 'rain boots'],
        attributeSchema: 'fashion',
        active: true,
        safetyPolicy: 'allowed',
      },
      {
        id: `${deptId}_footwear_sandals`,
        label: 'Sandals',
        parentId: `${deptId}_footwear`,
        keywords: [deptKeyword, 'footwear', 'sandals'],
        attributeSchema: 'fashion',
        active: true,
        safetyPolicy: 'allowed',
      }
    );
  }

  return nodes;
}

export const FASHION_FOOTWEAR_BAGS_CATEGORIES: CategoryNode[] = [
  // 1. Fashion & Clothing
  {
    id: 'fashion_clothing',
    label: 'Fashion & Clothing',
    parentId: null,
    keywords: ['fashion', 'clothing', 'apparel', 'garments', 'wardrobe', 'linen', 'denim'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
    featuredOrder: 1,
  },
  // 17 Subcategories under Fashion & Clothing
  {
    id: 'fashion_womenswear',
    label: 'Womenswear',
    parentId: 'fashion_clothing',
    keywords: ['womens', 'womenswear', 'ladies', 'clothing'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_menswear',
    label: 'Menswear',
    parentId: 'fashion_clothing',
    keywords: ['mens', 'menswear', 'jacket', 'shirt', 'flax'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_kidswear',
    label: 'Kidswear',
    parentId: 'fashion_clothing',
    keywords: ['kids', 'kidswear', 'children', 'youth'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_vintage',
    label: 'Vintage Clothing',
    parentId: 'fashion_clothing',
    keywords: ['vintage', 'archive', 'retro', 'secondhand', '90s', '80s'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_streetwear',
    label: 'Streetwear',
    parentId: 'fashion_clothing',
    keywords: ['streetwear', 'hoodie', 'graphic tee', 'skate'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_designer',
    label: 'Designer Fashion',
    parentId: 'fashion_clothing',
    keywords: ['designer', 'runway', 'luxury', 'atelier'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_activewear',
    label: 'Activewear',
    parentId: 'fashion_clothing',
    keywords: ['activewear', 'gym', 'leggings', 'running'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_sportswear',
    label: 'Sportswear',
    parentId: 'fashion_clothing',
    keywords: ['sportswear', 'tracksuit', 'jersey', 'athletic'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_workwear',
    label: 'Workwear',
    parentId: 'fashion_clothing',
    keywords: ['workwear', 'chore jacket', 'canvas', 'utility', 'flax'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_formalwear',
    label: 'Formalwear',
    parentId: 'fashion_clothing',
    keywords: ['formal', 'tuxedo', 'suit', 'eveningwear'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_occasionwear',
    label: 'Occasionwear',
    parentId: 'fashion_clothing',
    keywords: ['occasion', 'wedding', 'cocktail', 'prom'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_traditional',
    label: 'Traditional Clothing',
    parentId: 'fashion_clothing',
    keywords: ['traditional', 'kimono', 'sari', 'cultural attire', 'linen'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_maternity',
    label: 'Maternity Clothing',
    parentId: 'fashion_clothing',
    keywords: ['maternity', 'nursing wear', 'pregnancy'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_underwear_lingerie',
    label: 'Underwear & Lingerie',
    parentId: 'fashion_clothing',
    keywords: ['underwear', 'lingerie', 'intimates', 'bra'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_sleepwear',
    label: 'Sleepwear',
    parentId: 'fashion_clothing',
    keywords: ['sleepwear', 'pyjamas', 'pajamas', 'robe', 'loungewear'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_swimwear',
    label: 'Swimwear',
    parentId: 'fashion_clothing',
    keywords: ['swimwear', 'swimsuit', 'bikini', 'boardshorts'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },
  {
    id: 'fashion_costumes',
    label: 'Costumes',
    parentId: 'fashion_clothing',
    keywords: ['costume', 'cosplay', 'fancy dress'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
  },

  // Deep nested garment trees (Womenswear -> Tops -> T-shirts, Menswear -> Bottoms -> Jeans, Kidswear -> Footwear -> Sneakers, etc.)
  ...buildDepartmentBranches('fashion_womenswear', 'womenswear', { includeBlousesAndDresses: true }),
  ...buildDepartmentBranches('fashion_menswear', 'menswear', { includeBlousesAndDresses: false }),
  ...buildDepartmentBranches('fashion_kidswear', 'kidswear', {
    includeBlousesAndDresses: true,
    includeFootwearBranch: true,
  }),
  ...buildDepartmentBranches('fashion_vintage', 'vintage', { includeBlousesAndDresses: true }),
  ...buildDepartmentBranches('fashion_streetwear', 'streetwear', { includeBlousesAndDresses: false }),
  ...buildDepartmentBranches('fashion_workwear', 'workwear', { includeBlousesAndDresses: false }),

  // 2. Shoes & Footwear (13 subcategories)
  {
    id: 'shoes_footwear',
    label: 'Shoes & Footwear',
    parentId: null,
    keywords: ['shoes', 'footwear', 'sneakers', 'boots', 'trainers'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
    featuredOrder: 2,
  },
  { id: 'shoes_sneakers', label: 'Sneakers', parentId: 'shoes_footwear', keywords: ['sneakers', 'kicks'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_trainers', label: 'Trainers', parentId: 'shoes_footwear', keywords: ['trainers', 'running shoes'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_casual', label: 'Casual Shoes', parentId: 'shoes_footwear', keywords: ['casual shoes', 'canvas shoes'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_formal', label: 'Formal Shoes', parentId: 'shoes_footwear', keywords: ['formal shoes', 'oxfords', 'derbies', 'brogues'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_boots', label: 'Boots', parentId: 'shoes_footwear', keywords: ['boots', 'chelsea boots', 'leather boots'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_sandals', label: 'Sandals', parentId: 'shoes_footwear', keywords: ['sandals', 'strappy sandals'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_slides', label: 'Slides', parentId: 'shoes_footwear', keywords: ['slides', 'mules', 'slippers'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_heels', label: 'Heels', parentId: 'shoes_footwear', keywords: ['heels', 'pumps', 'stiletto'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_flats', label: 'Flats', parentId: 'shoes_footwear', keywords: ['flats', 'ballet flats'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_loafers', label: 'Loafers', parentId: 'shoes_footwear', keywords: ['loafers', 'penny loafers'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_sports', label: 'Sports Shoes', parentId: 'shoes_footwear', keywords: ['cleats', 'court shoes', 'trail shoes'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_kids', label: "Kids' Shoes", parentId: 'shoes_footwear', keywords: ['kids shoes', 'toddler shoes'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'shoes_vintage', label: 'Vintage Footwear', parentId: 'shoes_footwear', keywords: ['vintage shoes', 'retro sneakers'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },

  // 3. Bags & Accessories (15 subcategories)
  {
    id: 'bags_accessories',
    label: 'Bags & Accessories',
    parentId: null,
    keywords: ['bags', 'accessories', 'luggage', 'leather bag', 'weekender', 'watches', 'jewellery'],
    attributeSchema: 'fashion',
    active: true,
    safetyPolicy: 'allowed',
    featuredOrder: 3,
  },
  { id: 'bags_handbags', label: 'Handbags', parentId: 'bags_accessories', keywords: ['handbag', 'purse', 'shoulder bag'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_backpacks', label: 'Backpacks', parentId: 'bags_accessories', keywords: ['backpack', 'rucksack', 'daypack'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_crossbody', label: 'Crossbody Bags', parentId: 'bags_accessories', keywords: ['crossbody', 'sling bag', 'messenger'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_tote', label: 'Tote Bags', parentId: 'bags_accessories', keywords: ['tote', 'canvas tote', 'leather tote'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_luggage', label: 'Luggage', parentId: 'bags_accessories', keywords: ['luggage', 'weekender', 'duffel', 'suitcase', 'carry-on'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_wallets', label: 'Wallets', parentId: 'bags_accessories', keywords: ['wallet', 'cardholder', 'bifold'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_belts', label: 'Belts', parentId: 'bags_accessories', keywords: ['belt', 'leather belt'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_sunglasses', label: 'Sunglasses', parentId: 'bags_accessories', keywords: ['sunglasses', 'eyewear', 'shades'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_hats_caps', label: 'Hats & Caps', parentId: 'bags_accessories', keywords: ['hat', 'cap', 'beanie', 'bucket hat'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_scarves', label: 'Scarves', parentId: 'bags_accessories', keywords: ['scarf', 'silk scarf', 'cashmere scarf'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_gloves', label: 'Gloves', parentId: 'bags_accessories', keywords: ['gloves', 'leather gloves'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_watches', label: 'Watches', parentId: 'bags_accessories', keywords: ['watch', 'wristwatch', 'chronograph'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_jewellery', label: 'Jewellery', parentId: 'bags_accessories', keywords: ['jewellery', 'jewelry', 'ring', 'necklace', 'bracelet'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_hair_accessories', label: 'Hair Accessories', parentId: 'bags_accessories', keywords: ['hair clip', 'claw clip', 'headband'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
  { id: 'bags_fashion_accessories', label: 'Fashion Accessories', parentId: 'bags_accessories', keywords: ['keychain', 'tie', 'cufflinks', 'accessories'], attributeSchema: 'fashion', active: true, safetyPolicy: 'allowed' },
];
