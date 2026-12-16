import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Layers, Search, X } from 'lucide-react';
import {
  getCategoryById,
  getChildren,
  ROOT_CATEGORIES,
  searchCategories,
} from '../data/categories';

interface CategoryMenuProps {
  selectedCategoryId: string | null;
  listingCounts: Map<string, number>;
  onSelectCategory: (categoryId: string | null) => void;
  onOpenAllCategories: () => void;
}

export function CategoryMenu({
  selectedCategoryId,
  listingCounts,
  onSelectCategory,
  onOpenAllCategories,
}: CategoryMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredRootId, setHoveredRootId] = useState<string>('fashion_clothing');
  const [filterText, setFilterText] = useState('');

  const selectedCategory = useMemo(
    () => (selectedCategoryId ? getCategoryById(selectedCategoryId) : undefined),
    [selectedCategoryId]
  );

  const filteredMatches = useMemo(() => {
    if (!filterText.trim()) return [];
    return searchCategories(filterText, true).slice(0, 12);
  }, [filterText]);

  const activeSubcategories = useMemo(() => getChildren(hoveredRootId), [hoveredRootId]);

  const handlePick = (categoryId: string | null) => {
    onSelectCategory(categoryId);
    setIsOpen(false);
    setFilterText('');
  };

  return (
    <div className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`btn-tactile inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
          isOpen || selectedCategoryId
            ? 'bg-[#ECEEF2] text-[#111115] dark:bg-[#22222A] dark:text-[#F4F4F5]'
            : 'bg-white text-[#111115] shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none dark:hover:bg-[#1E1E24]'
        }`}
      >
        <Layers className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
        <span>{selectedCategory?.label ?? 'All Categories'}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#52525B] dark:text-[#A1A1AA] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {selectedCategoryId && (
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          aria-label="Clear selected category"
          className="btn-tactile flex h-[40px] w-[40px] items-center justify-center rounded-full bg-white text-[#52525B] shadow-[0_1px_2px_rgba(17,17,21,0.04)] cursor-pointer hover:bg-[#ECEEF2] hover:text-[#111115] dark:bg-[#16161B] dark:text-[#A1A1AA] dark:shadow-none dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
          />
          <div className="animate-vylo-tab absolute left-0 top-full z-40 mt-2 w-[min(92vw,720px)] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-[#16161B]">
            <div className="flex items-center gap-2 bg-[#F5F5F7] px-4 py-3 dark:bg-[#1B1B22]">
              <Search className="h-4 w-4 text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search any of 21 categories or 300+ subcategories..."
                className="flex-1 bg-transparent text-xs text-[#111115] placeholder:text-[#71717A] focus:outline-none dark:text-[#F4F4F5]"
              />
              {filterText && (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  aria-label="Clear category filter"
                  className="text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenAllCategories();
                }}
                className="ml-2 text-xs font-semibold text-[#059669] hover:underline dark:text-[#34D399] whitespace-nowrap cursor-pointer"
              >
                Full directory →
              </button>
            </div>

            {filterText.trim() ? (
              <div className="max-h-80 overflow-y-auto p-3">
                {filteredMatches.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    No categories matched &ldquo;{filterText}&rdquo;
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {filteredMatches.map((node) => {
                      const count = listingCounts.get(node.id) ?? 0;
                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => handlePick(node.id)}
                          className="flex min-h-[38px] items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[#111115] hover:bg-black/[0.05] dark:text-[#F4F4F5] dark:hover:bg-white/[0.06] cursor-pointer"
                        >
                          <span className="truncate font-medium">{node.label}</span>
                          {count > 0 && (
                            <span className="font-money text-[11px] tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="max-h-80 overflow-y-auto bg-[#F7F8FA] p-2 dark:bg-[#131318] sm:col-span-5">
                  <button
                    type="button"
                    onClick={() => handlePick(null)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                      !selectedCategoryId
                        ? 'bg-[#10B981]/15 font-semibold text-[#059669] dark:text-[#34D399]'
                        : 'text-[#111115] hover:bg-black/[0.05] dark:text-[#F4F4F5] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span>All Marketplace Listings</span>
                  </button>

                  {ROOT_CATEGORIES.map((root) => {
                    const active = hoveredRootId === root.id;
                    const count = listingCounts.get(root.id) ?? 0;
                    return (
                      <button
                        key={root.id}
                        type="button"
                        onMouseEnter={() => setHoveredRootId(root.id)}
                        onFocus={() => setHoveredRootId(root.id)}
                        onClick={() => handlePick(root.id)}
                        className={`mt-0.5 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-black/[0.06] font-semibold text-[#111115] dark:bg-white/[0.08] dark:text-[#F4F4F5]'
                            : 'text-[#52525B] hover:bg-black/[0.04] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-white/[0.05] dark:hover:text-[#F4F4F5]'
                        }`}
                      >
                        <span className="truncate">{root.label}</span>
                        <span className="inline-flex items-center gap-1.5 shrink-0">
                          {count > 0 && (
                            <span className="font-money text-[11px] tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                              {count}
                            </span>
                          )}
                          <ChevronRight className="h-3 w-3 text-[#71717A]" aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="max-h-80 overflow-y-auto p-4 sm:col-span-7">
                  <div className="flex items-center justify-between gap-2 pb-3">
                    <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      {ROOT_CATEGORIES.find((r) => r.id === hoveredRootId)?.label}
                    </p>
                    <button
                      type="button"
                      onClick={() => handlePick(hoveredRootId)}
                      className="text-[11px] font-medium text-[#059669] hover:underline dark:text-[#34D399] cursor-pointer"
                    >
                      View all
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {activeSubcategories.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handlePick(sub.id)}
                        className="rounded-xl px-2.5 py-2 text-left text-xs text-[#3F3F46] hover:bg-black/[0.05] hover:text-[#111115] dark:text-[#D4D4D8] dark:hover:bg-white/[0.06] dark:hover:text-[#F4F4F5] cursor-pointer truncate"
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
