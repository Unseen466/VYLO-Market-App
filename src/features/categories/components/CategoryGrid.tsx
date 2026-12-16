import {
  Armchair,
  Baby,
  BookOpen,
  Briefcase,
  Car,
  ChevronRight,
  Cpu,
  Dumbbell,
  Flower2,
  Footprints,
  Gamepad2,
  Gift,
  Hammer,
  Home,
  Layers,
  Lock,
  Palette,
  PawPrint,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trophy,
  UtensilsCrossed,
} from 'lucide-react';
import { getChildren } from '../data/categories';
import type { CategoryNode } from '../types/category';

interface CategoryGridProps {
  categories: CategoryNode[];
  selectedCategoryId: string | null;
  listingCounts: Map<string, number>;
  onSelectCategory: (categoryId: string) => void;
}

const ROOT_ICON_MAP: Record<string, typeof Shirt> = {
  fashion_clothing: Shirt,
  shoes_footwear: Footprints,
  bags_accessories: ShoppingBag,
  electronics: Cpu,
  home_furniture: Armchair,
  property_housing: Home,
  vehicles_automotive: Car,
  family_kids: Baby,
  beauty_personal_care: Sparkles,
  sports_outdoors: Dumbbell,
  garden_outdoor: Flower2,
  diy_tools: Hammer,
  art_handmade_crafts: Palette,
  collectibles_antiques: Trophy,
  books_music_entertainment: BookOpen,
  toys_games: Gamepad2,
  pet_supplies: PawPrint,
  office_business: Briefcase,
  food_drink: UtensilsCrossed,
  free_stuff: Gift,
  other_misc: Layers,
};

export function CategoryGrid({
  categories,
  selectedCategoryId,
  listingCounts,
  onSelectCategory,
}: CategoryGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat) => {
        const Icon = ROOT_ICON_MAP[cat.id] ?? Layers;
        const childCount = getChildren(cat.id).length;
        const liveCount = listingCounts.get(cat.id) ?? 0;
        const isSelected = selectedCategoryId === cat.id;
        const isDisabled = !cat.active || cat.safetyPolicy === 'restricted_review';

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className={`btn-tactile group flex min-h-[76px] items-center justify-between gap-3 rounded-2xl p-4 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#10B981] ${
              isSelected
                ? 'bg-[#10B981]/15'
                : isDisabled
                  ? 'bg-white opacity-70 shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:shadow-none dark:hover:bg-[#1B1B21]'
                  : 'bg-white shadow-[0_1px_2px_rgba(17,17,21,0.04)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:shadow-none dark:hover:bg-[#1E1E25]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  isSelected
                    ? 'bg-[#10B981]/20 text-[#059669] dark:text-[#34D399]'
                    : 'bg-[#F0F1F4] text-[#111115] dark:bg-[#22222A] dark:text-[#F4F4F5]'
                }`}
              >
                {isDisabled ? (
                  <Lock className="h-4 w-4 text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true" />
                ) : (
                  <Icon className="h-4 w-4" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                  {cat.label}
                </p>
                <p className="mt-0.5 truncate font-money text-xs text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                  {isDisabled
                    ? 'Under review'
                    : [
                        childCount > 0 ? `${childCount} subcategories` : null,
                        liveCount > 0 ? `${liveCount} ${liveCount === 1 ? 'listing' : 'listings'}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Ready for listings'}
                </p>
              </div>
            </div>

            <ChevronRight
              className="h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#111115] dark:group-hover:text-[#F4F4F5]"
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
