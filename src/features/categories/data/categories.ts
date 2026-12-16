import type { Product } from '../../../types';
import type { CategoryAttributeSchemaId, CategoryNode } from '../types/category';
import { ELECTRONICS_CATEGORIES } from './electronics';
import { FASHION_FOOTWEAR_BAGS_CATEGORIES } from './fashion';
import { HOME_PROPERTY_GARDEN_DIY_CATEGORIES } from './home';
import { MARKETPLACE_BROAD_CATEGORIES } from './marketplaceCategories';

/** Exact ordered order of the 21 top-level international marketplace categories */
export const TOP_LEVEL_CATEGORY_ORDER: string[] = [
  'fashion_clothing',
  'shoes_footwear',
  'bags_accessories',
  'electronics',
  'home_furniture',
  'property_housing',
  'vehicles_automotive',
  'family_kids',
  'beauty_personal_care',
  'sports_outdoors',
  'garden_outdoor',
  'diy_tools',
  'art_handmade_crafts',
  'collectibles_antiques',
  'books_music_entertainment',
  'toys_games',
  'pet_supplies',
  'office_business',
  'food_drink',
  'free_stuff',
  'other_misc',
];

export const ALL_CATEGORIES: CategoryNode[] = [
  ...FASHION_FOOTWEAR_BAGS_CATEGORIES,
  ...ELECTRONICS_CATEGORIES,
  ...HOME_PROPERTY_GARDEN_DIY_CATEGORIES,
  ...MARKETPLACE_BROAD_CATEGORIES,
];

export const CATEGORY_BY_ID: Map<string, CategoryNode> = new Map(
  ALL_CATEGORIES.map((node) => [node.id, node])
);

const CHILDREN_BY_PARENT: Map<string | null, CategoryNode[]> = new Map();
for (const node of ALL_CATEGORIES) {
  const list = CHILDREN_BY_PARENT.get(node.parentId) ?? [];
  list.push(node);
  CHILDREN_BY_PARENT.set(node.parentId, list);
}

const ORDER_INDEX = new Map(TOP_LEVEL_CATEGORY_ORDER.map((id, index) => [id, index]));

export const ROOT_CATEGORIES: CategoryNode[] = (CHILDREN_BY_PARENT.get(null) ?? [])
  .slice()
  .sort((a, b) => (ORDER_INDEX.get(a.id) ?? 999) - (ORDER_INDEX.get(b.id) ?? 999));

export const FEATURED_ROOT_CATEGORIES: CategoryNode[] = ROOT_CATEGORIES.filter(
  (c) => c.featuredOrder !== undefined
).sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));

export function getCategoryById(categoryId: string | undefined | null): CategoryNode | undefined {
  if (!categoryId) return undefined;
  return CATEGORY_BY_ID.get(categoryId);
}

export function getChildren(parentId: string | null): CategoryNode[] {
  if (parentId === null) return ROOT_CATEGORIES;
  return CHILDREN_BY_PARENT.get(parentId) ?? [];
}

export function getAncestors(categoryId: string): CategoryNode[] {
  const path: CategoryNode[] = [];
  let current = CATEGORY_BY_ID.get(categoryId);
  const guard = new Set<string>();
  while (current && !guard.has(current.id)) {
    guard.add(current.id);
    path.unshift(current);
    current = current.parentId ? CATEGORY_BY_ID.get(current.parentId) : undefined;
  }
  return path;
}

export function getRootCategory(categoryId: string): CategoryNode | undefined {
  const ancestors = getAncestors(categoryId);
  return ancestors[0];
}

export function getCategoryBreadcrumbLabels(categoryId: string): string[] {
  return getAncestors(categoryId).map((node) => node.label);
}

export function getDescendantIds(categoryId: string): Set<string> {
  const result = new Set<string>();
  const stack = [categoryId];
  while (stack.length > 0) {
    const id = stack.pop();
    if (!id || result.has(id)) continue;
    result.add(id);
    for (const child of getChildren(id)) {
      stack.push(child.id);
    }
  }
  return result;
}

export function isCategoryMatch(productCategoryId: string, selectedCategoryId: string | null): boolean {
  if (!selectedCategoryId || selectedCategoryId === 'all') return true;
  const descendants = getDescendantIds(selectedCategoryId);
  return descendants.has(productCategoryId);
}

export function getEffectiveAttributeSchema(categoryId: string): CategoryAttributeSchemaId {
  const ancestors = getAncestors(categoryId);
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const schema = ancestors[i]?.attributeSchema;
    if (schema) return schema;
  }
  return 'general';
}

export function isCategoryProperty(categoryId: string): boolean {
  return getAncestors(categoryId).some((node) => Boolean(node.isProperty));
}

export function isCategoryFree(categoryId: string): boolean {
  return getAncestors(categoryId).some((node) => Boolean(node.isFreeCategory));
}

export function isCategorySelectable(categoryId: string): boolean {
  const ancestors = getAncestors(categoryId);
  if (ancestors.length === 0) return false;
  return ancestors.every((node) => node.active && node.safetyPolicy !== 'restricted_review');
}

export function getEffectivePolicyNotice(categoryId: string): string | undefined {
  const ancestors = getAncestors(categoryId);
  for (let i = ancestors.length - 1; i >= 0; i--) {
    if (ancestors[i]?.policyNotice) return ancestors[i].policyNotice;
  }
  return undefined;
}

export function searchCategories(query: string, includeInactive = true): CategoryNode[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return ROOT_CATEGORIES;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const scored: Array<{ node: CategoryNode; score: number }> = [];

  for (const node of ALL_CATEGORIES) {
    if (!includeInactive && !node.active) continue;
    const breadcrumb = getCategoryBreadcrumbLabels(node.id).join(' ').toLowerCase();
    const haystack = `${node.label} ${node.keywords.join(' ')} ${breadcrumb}`.toLowerCase();

    if (!tokens.every((token) => haystack.includes(token))) continue;

    let score = 0;
    const labelLower = node.label.toLowerCase();
    if (labelLower === trimmed) score += 100;
    else if (labelLower.startsWith(trimmed)) score += 60;
    else if (labelLower.includes(trimmed)) score += 35;
    if (node.parentId === null) score += 15;
    if (node.keywords.some((kw) => kw.toLowerCase() === trimmed)) score += 25;

    scored.push({ node, score });
  }

  return scored.sort((a, b) => b.score - a.score || a.node.label.localeCompare(b.node.label)).map((s) => s.node);
}

/** Counts strictly live active listings in the catalog — never synthetic numbers */
export function getCategoryListingCounts(products: Product[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const product of products) {
    if (product.listingStatus && product.listingStatus !== 'active') continue;
    for (const ancestor of getAncestors(product.categoryId)) {
      counts.set(ancestor.id, (counts.get(ancestor.id) ?? 0) + 1);
    }
  }
  return counts;
}
