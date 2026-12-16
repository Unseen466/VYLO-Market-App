import { describe, expect, it } from 'vitest';
import { INITIAL_PRODUCTS, INITIAL_SELLERS, isCustomUserListing } from '../../../data/marketplace';
import {
  ALL_CATEGORIES,
  detectProhibitedContent,
  getCategoryBreadcrumbLabels,
  getChildren,
  getDescendantIds,
  getEffectiveAttributeSchema,
  isCategoryMatch,
  isCategoryProperty,
  isCategorySelectable,
  ROOT_CATEGORIES,
  searchCategories,
} from '../index';

describe('VYLO 21-category taxonomy', () => {
  it('defines all 21 top-level marketplace categories', () => {
    expect(ROOT_CATEGORIES).toHaveLength(21);
    const rootIds = ROOT_CATEGORIES.map((c) => c.id);
    expect(rootIds).toContain('fashion_clothing');
    expect(rootIds).toContain('electronics');
    expect(rootIds).toContain('property_housing');
    expect(rootIds).toContain('vehicles_automotive');
    expect(rootIds).toContain('art_handmade_crafts');
    expect(rootIds).toContain('food_drink');
    expect(rootIds).toContain('free_stuff');
    expect(rootIds).toContain('other_misc');
  });

  it('supports deep fashion garment hierarchies including Womenswear -> Tops -> T-shirts and Kidswear -> Footwear -> Sneakers', () => {
    expect(getCategoryBreadcrumbLabels('fashion_womenswear_tops_t_shirts')).toEqual([
      'Fashion & Clothing',
      'Womenswear',
      'Tops',
      'T-shirts',
    ]);

    expect(getCategoryBreadcrumbLabels('fashion_menswear_bottoms_jeans')).toEqual([
      'Fashion & Clothing',
      'Menswear',
      'Bottoms',
      'Jeans',
    ]);

    expect(getCategoryBreadcrumbLabels('fashion_kidswear_footwear_sneakers')).toEqual([
      'Fashion & Clothing',
      'Kidswear',
      'Footwear',
      'Sneakers',
    ]);
  });

  it('resolves descendant matching across root and subcategory filters', () => {
    const fashionDescendants = getDescendantIds('fashion_clothing');
    expect(fashionDescendants.has('fashion_womenswear_tops_t_shirts')).toBe(true);
    expect(isCategoryMatch('fashion_menswear_outerwear_jackets', 'fashion_clothing')).toBe(true);
    expect(isCategoryMatch('electronics_audio_equipment', 'fashion_clothing')).toBe(false);
  });

  it('maps domain schemas and property flags accurately', () => {
    expect(getEffectiveAttributeSchema('fashion_womenswear_tops_t_shirts')).toBe('fashion');
    expect(getEffectiveAttributeSchema('electronics_graphics_cards')).toBe('electronics');
    expect(getEffectiveAttributeSchema('vehicles_ev')).toBe('vehicles');
    expect(getEffectiveAttributeSchema('property_apartments_for_rent')).toBe('property');
    expect(isCategoryProperty('property_apartments_for_rent')).toBe(true);
    expect(isCategoryProperty('home_sofas')).toBe(false);
  });

  it('disables food_drink pending safety review and screens prohibited goods', () => {
    expect(isCategorySelectable('food_drink')).toBe(false);
    expect(isCategorySelectable('food_coffee_tea')).toBe(false);
    expect(isCategorySelectable('art_ceramics_pottery')).toBe(true);

    expect(detectProhibitedContent('Handgun ammunition box')?.id).toBe('weapons_ammunition');
    expect(detectProhibitedContent('Live puppy for sale')?.id).toBe('live_animals');
    expect(detectProhibitedContent('Handcrafted stoneware mug')).toBeNull();
  });

  it('searches across categories and international synonyms', () => {
    const gpuMatches = searchCategories('gpu');
    expect(gpuMatches.some((c) => c.id === 'electronics_graphics_cards')).toBe(true);

    const flatMatches = searchCategories('apartment rent');
    expect(flatMatches.some((c) => c.id === 'property_apartments_for_rent')).toBe(true);

    // Ensure every node resolves cleanly to a parent or root
    expect(ALL_CATEGORIES.every((node) => node.parentId === null || getChildren(node.parentId).some((c) => c.id === node.id))).toBe(true);
  });

  it('keeps all 19 seed listings valid with unique IDs, SKUs, sellers, real images, and selectable categories', () => {
    expect(INITIAL_PRODUCTS).toHaveLength(19);
    const ids = new Set(INITIAL_PRODUCTS.map((p) => p.id));
    const skus = new Set(INITIAL_PRODUCTS.map((p) => p.sku));
    const sellerIds = new Set(INITIAL_SELLERS.map((s) => s.id));

    expect(ids.size).toBe(19);
    expect(skus.size).toBe(19);
    for (const product of INITIAL_PRODUCTS) {
      expect(sellerIds.has(product.sellerId)).toBe(true);
      expect(isCategorySelectable(product.categoryId)).toBe(true);
      expect(product.image).toBeTruthy();
      expect(product.image.startsWith('data:image/svg')).toBe(false);
      expect(isCustomUserListing(product.id)).toBe(false);
    }
    expect(isCustomUserListing('prod-custom-1765700000000')).toBe(true);
  });
});
