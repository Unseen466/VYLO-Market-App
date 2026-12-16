import { describe, expect, it } from 'vitest';
import { INITIAL_PRODUCTS, INITIAL_SELLERS } from '../../data/marketplace';
import {
  filterAndRankProducts,
  parseIntelligentQuery,
  suggestSellerListingDetails,
} from '../intelligentSearch';

describe('intelligentSearch and catalog filtering', () => {
  it('parses price caps, free items, and location hints', () => {
    const underIntent = parseIntelligentQuery('ceramic under $100');
    expect(underIntent.maxPrice).toBe(100);
    expect(underIntent.detectedCategoryId).toBeDefined();

    const freeIntent = parseIntelligentQuery('free furniture');
    expect(freeIntent.freeOnly).toBe(true);
    expect(freeIntent.maxPrice).toBe(0);

    const kyotoIntent = parseIntelligentQuery('apartments for rent kyoto');
    expect(kyotoIntent.detectedLocation).toBe('kyoto');
  });

  it('filters catalog accurately by taxonomy hierarchy, condition, and free price', () => {
    const allResults = filterAndRankProducts(
      INITIAL_PRODUCTS,
      INITIAL_SELLERS,
      parseIntelligentQuery(''),
      'fashion_clothing'
    );
    expect(allResults.some((p) => p.id === 'prod-linen-jacket')).toBe(true);
    expect(allResults.some((p) => p.id === 'prod-analog-synth')).toBe(false);

    const freeResults = filterAndRankProducts(
      INITIAL_PRODUCTS,
      INITIAL_SELLERS,
      parseIntelligentQuery(''),
      null,
      { freeOnly: true }
    );
    expect(freeResults.every((p) => p.price === 0)).toBe(true);
    expect(freeResults.some((p) => p.id === 'prod-free-bookshelf')).toBe(true);

    const nwtResults = filterAndRankProducts(
      INITIAL_PRODUCTS,
      INITIAL_SELLERS,
      parseIntelligentQuery(''),
      null,
      { condition: 'New with tags' }
    );
    expect(nwtResults.some((p) => p.id === 'prod-linen-jacket')).toBe(true);
  });

  it('suggests appropriate taxonomy categories and auto-fills specs for new seller listings', () => {
    const sneakerSuggestion = suggestSellerListingDetails('Vintage leather sneakers', 'Size EU 42');
    expect(sneakerSuggestion.categoryId).toBe('shoes_sneakers');
    expect(sneakerSuggestion.suggestedCondition).toBe('Vintage');
    expect(sneakerSuggestion.suggestedAttributes.size).toBe('EU 42');

    const cameraSuggestion = suggestSellerListingDetails(
      'Leica M6 35mm film camera €1450',
      'Brand new in box, pickup in Berlin'
    );
    expect(cameraSuggestion.categoryId).toBe('electronics_cameras');
    expect(cameraSuggestion.suggestedPrice).toBe(1450);
    expect(cameraSuggestion.suggestedCurrency).toBe('EUR');
    expect(cameraSuggestion.suggestedOrigin).toBe('Berlin, Germany');
    expect(cameraSuggestion.suggestedAttributes.brand).toBe('Leica');

    const freeSuggestion = suggestSellerListingDetails('Free moving boxes giveaway', 'Local pickup');
    expect(freeSuggestion.categoryId).toBe('free_community_giveaways');
    expect(freeSuggestion.suggestedPrice).toBe(0);
    expect(freeSuggestion.suggestedIsOneTimeSale).toBe(false);

    const oneTimeSuggestion = suggestSellerListingDetails(
      'Custom Walnut Desk Lamp',
      'One-time sale — one of a kind piece, no restock once sold.'
    );
    expect(oneTimeSuggestion.suggestedIsOneTimeSale).toBe(true);
  });
});
