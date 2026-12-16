import { ChevronRight } from 'lucide-react';
import { getAncestors } from '../data/categories';

interface CategoryBreadcrumbsProps {
  categoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  rootLabel?: string;
}

export function CategoryBreadcrumbs({
  categoryId,
  onSelectCategory,
  rootLabel = 'All Categories',
}: CategoryBreadcrumbsProps) {
  const ancestors = categoryId ? getAncestors(categoryId) : [];

  return (
    <nav aria-label="Category breadcrumbs" className="flex flex-wrap items-center gap-1 text-xs">
      <button
        type="button"
        onClick={() => onSelectCategory(null)}
        className={`min-h-[32px] rounded-md px-1.5 py-1 transition-colors cursor-pointer ${
          ancestors.length === 0
            ? 'font-semibold text-[#111115] dark:text-[#F4F4F5]'
            : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
        }`}
      >
        {rootLabel}
      </button>

      {ancestors.map((node, index) => {
        const isLast = index === ancestors.length - 1;
        return (
          <span key={node.id} className="inline-flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onSelectCategory(node.id)}
              aria-current={isLast ? 'page' : undefined}
              className={`min-h-[32px] rounded-md px-1.5 py-1 transition-colors cursor-pointer ${
                isLast
                  ? 'font-semibold text-[#059669] dark:text-[#34D399]'
                  : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
              }`}
            >
              {node.label}
            </button>
          </span>
        );
      })}
    </nav>
  );
}
