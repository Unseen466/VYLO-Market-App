import { useMemo, useState } from 'react';
import {
  getAncestors,
  getCategoryById,
  getChildren,
  ROOT_CATEGORIES,
  searchCategories,
} from '../data/categories';
import type { CategoryNode } from '../types/category';

export function useCategoryNavigation(initialCategoryId: string | null = null) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(initialCategoryId);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedCategory = useMemo(
    () => (selectedCategoryId ? getCategoryById(selectedCategoryId) ?? null : null),
    [selectedCategoryId]
  );

  const breadcrumbs = useMemo(
    () => (selectedCategoryId ? getAncestors(selectedCategoryId) : []),
    [selectedCategoryId]
  );

  const visibleNodes = useMemo<CategoryNode[]>(() => {
    if (searchQuery.trim()) {
      return searchCategories(searchQuery, true);
    }
    if (!selectedCategoryId) {
      return ROOT_CATEGORIES;
    }
    const children = getChildren(selectedCategoryId);
    if (children.length > 0) return children;
    const parentId = selectedCategory?.parentId ?? null;
    return getChildren(parentId);
  }, [searchQuery, selectedCategoryId, selectedCategory]);

  const selectCategory = (categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    setSearchQuery('');
  };

  const resetNavigation = () => {
    setSelectedCategoryId(null);
    setSearchQuery('');
  };

  return {
    selectedCategoryId,
    selectedCategory,
    breadcrumbs,
    visibleNodes,
    searchQuery,
    setSearchQuery,
    selectCategory,
    resetNavigation,
  };
}
