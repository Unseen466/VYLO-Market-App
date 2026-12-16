import { useMemo, useState } from 'react';
import { AlertCircle, Check, ChevronRight, Lock, Search, X } from 'lucide-react';
import {
  getAncestors,
  getCategoryBreadcrumbLabels,
  getCategoryById,
  getChildren,
  getEffectivePolicyNotice,
  isCategorySelectable,
  ROOT_CATEGORIES,
  searchCategories,
} from '../data/categories';

interface CategorySelectorProps {
  value: string;
  onChange: (categoryId: string) => void;
}

export function CategorySelector({ value, onChange }: CategorySelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const ancestors = useMemo(() => getAncestors(value), [value]);
  const rootId = ancestors[0]?.id ?? 'fashion_clothing';
  const subId = ancestors[1]?.id ?? '';
  const leafId = ancestors[2]?.id ?? '';

  const level2Options = useMemo(() => getChildren(rootId), [rootId]);
  const level3Options = useMemo(() => (subId ? getChildren(subId) : []), [subId]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchCategories(searchQuery, true).slice(0, 10);
  }, [searchQuery]);

  const selectedNode = getCategoryById(value);
  const policyNotice = getEffectivePolicyNotice(value);
  const selectable = isCategorySelectable(value);

  const handleRootSelect = (nextRootId: string) => {
    const firstChild = getChildren(nextRootId)[0];
    onChange(firstChild ? firstChild.id : nextRootId);
  };

  const handleSubSelect = (nextSubId: string) => {
    const firstLeaf = getChildren(nextSubId)[0];
    onChange(firstLeaf ? firstLeaf.id : nextSubId);
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B] dark:text-[#A1A1AA]"
          aria-hidden="true"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search category (e.g. T-shirts, Apartments for Rent, Graphics Cards)..."
          className="min-h-[42px] w-full rounded-xl bg-[#F0F1F4] pl-9 pr-9 text-xs text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear category search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {searchQuery.trim() && (
        <div className="max-h-52 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-xl dark:bg-[#1E1E25]">
          {searchResults.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#52525B] dark:text-[#A1A1AA]">
              No matching categories found.
            </p>
          ) : (
            searchResults.map((node) => {
              const path = getCategoryBreadcrumbLabels(node.id).join(' › ');
              const allowed = isCategorySelectable(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  disabled={!allowed}
                  onClick={() => {
                    onChange(node.id);
                    setSearchQuery('');
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                    allowed
                      ? 'text-[#111115] hover:bg-black/[0.05] dark:text-[#F4F4F5] dark:hover:bg-white/[0.06] cursor-pointer'
                      : 'text-[#71717A] cursor-not-allowed'
                  }`}
                >
                  <span className="truncate">{path}</span>
                  {!allowed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#71717A] shrink-0">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      Paused
                    </span>
                  ) : value === node.id ? (
                    <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399] shrink-0" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="cat-lvl-1" className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
            Main Category
          </label>
          <select
            id="cat-lvl-1"
            value={rootId}
            onChange={(e) => handleRootSelect(e.target.value)}
            className="mt-1 min-h-[42px] w-full rounded-xl bg-[#F0F1F4] px-2.5 py-2 text-xs text-[#111115] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
          >
            {ROOT_CATEGORIES.map((root) => (
              <option key={root.id} value={root.id} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                {root.label}
                {!root.active ? ' (Under Review)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cat-lvl-2" className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
            Subcategory
          </label>
          <select
            id="cat-lvl-2"
            value={subId}
            disabled={level2Options.length === 0}
            onChange={(e) => handleSubSelect(e.target.value)}
            className="mt-1 min-h-[42px] w-full rounded-xl bg-[#F0F1F4] px-2.5 py-2 text-xs text-[#111115] disabled:opacity-50 focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
          >
            {level2Options.length === 0 ? (
              <option value="" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">Direct category</option>
            ) : (
              level2Options.map((sub) => (
                <option key={sub.id} value={sub.id} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                  {sub.label}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="cat-lvl-3" className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
            Specific Type
          </label>
          <select
            id="cat-lvl-3"
            value={leafId || (level3Options.length > 0 ? '' : value)}
            disabled={level3Options.length === 0}
            onChange={(e) => onChange(e.target.value || subId)}
            className="mt-1 min-h-[42px] w-full rounded-xl bg-[#F0F1F4] px-2.5 py-2 text-xs text-[#111115] disabled:opacity-50 focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
          >
            {level3Options.length === 0 ? (
              <option value="" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">No further type needed</option>
            ) : (
              <>
                <option value="" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">All {ancestors[1]?.label}</option>
                {level3Options.map((leaf) => (
                  <option key={leaf.id} value={leaf.id} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                    {leaf.label}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>
      </div>

      {ancestors.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
          <span>Selected path:</span>
          {ancestors.map((node, i) => (
            <span key={node.id} className="inline-flex items-center gap-1 text-[#111115] dark:text-[#F4F4F5] font-medium">
              {i > 0 && <ChevronRight className="h-3 w-3 text-[#71717A]" aria-hidden="true" />}
              <span>{node.label}</span>
            </span>
          ))}
        </div>
      )}

      {policyNotice && (
        <div
          className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs ${
            !selectable
              ? 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#451A1A]/50 dark:text-[#FCA5A5]'
              : 'bg-[#F0F1F4] text-[#3F3F46] dark:bg-[#1E1E25] dark:text-[#D4D4D8]'
          }`}
        >
          {!selectable ? (
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
          )}
          <div>
            <p className="font-semibold text-[#111115] dark:text-[#F4F4F5]">
              {!selectable
                ? `${selectedNode?.label ?? 'Category'} is temporarily unavailable`
                : 'Category Guidelines'}
            </p>
            <p className="mt-0.5 leading-relaxed">{policyNotice}</p>
          </div>
        </div>
      )}
    </div>
  );
}
