import {
  Bookmark,
  Compass,
  LayoutGrid,
  MessageSquare,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import type { Seller } from '../types';

export type ActiveTab =
  | 'marketplace'
  | 'categories'
  | 'inbox'
  | 'seller'
  | 'saved'
  | 'create'
  | 'profile';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  bagCount: number;
  unreadInboxCount: number;
  activeSeller?: Seller;
  onOpenBag: () => void;
}

const DESKTOP_NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  Icon: typeof Compass;
}> = [
  { id: 'marketplace', label: 'Explore', Icon: Compass },
  { id: 'inbox', label: 'Inbox', Icon: MessageSquare },
  { id: 'seller', label: 'Studio', Icon: LayoutGrid },
  { id: 'saved', label: 'Saved', Icon: Bookmark },
  { id: 'create', label: 'Create', Icon: Plus },
];

const MOBILE_PAGE_TITLES: Record<ActiveTab, string> = {
  marketplace: 'Discover',
  categories: 'Categories',
  inbox: 'Inbox',
  seller: 'Seller Studio',
  saved: 'Saved Pins',
  create: 'New Listing',
  profile: 'Seller Profile',
};

function getInitials(name?: string): string {
  if (!name) return 'VY';
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'VY'
  );
}

export function Header({
  activeTab,
  onSelectTab,
  bagCount,
  unreadInboxCount,
  activeSeller,
  onOpenBag,
}: HeaderProps) {
  const activeIndex = DESKTOP_NAV_ITEMS.findIndex((item) => item.id === activeTab);
  const leftGroup =
    activeIndex >= 0 ? DESKTOP_NAV_ITEMS.slice(0, activeIndex) : DESKTOP_NAV_ITEMS;
  const activeItem = activeIndex >= 0 ? DESKTOP_NAV_ITEMS[activeIndex] : null;
  const rightGroup = activeIndex >= 0 ? DESKTOP_NAV_ITEMS.slice(activeIndex + 1) : [];

  const sellerInitials = getInitials(activeSeller?.name);
  const isProfileActive = activeTab === 'profile';

  return (
    <header className="sticky top-0 z-30 bg-[#F5F5F7]/90 backdrop-blur-xl dark:bg-[#0B0B0D]/88">
      <div className="mx-auto flex h-[52px] max-w-[1360px] items-center justify-between gap-2 px-3 sm:px-6 md:h-[68px] md:gap-3 lg:gap-8">
        {/* Left: Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('marketplace')}
          className="btn-tactile inline-flex min-h-[44px] items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#111115] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981] dark:text-[#F4F4F5]"
        >
          <img
            src="/assets/aistudio/Sleek_Teal_Ribbon_Shopping_Bag_Logo_fbe3fffc.png"
            alt=""
            className="h-7 w-7 rounded-xl object-cover shrink-0 md:h-8 md:w-8"
          />
          <span className="sr-only lg:not-sr-only">VYLO</span>
        </button>

        {/* Mobile Native App Title */}
        <span className="font-display text-[15px] font-semibold tracking-tight text-[#111115] truncate dark:text-[#F4F4F5] md:hidden">
          {MOBILE_PAGE_TITLES[activeTab]}
        </span>

        {/* Desktop Pinterest Separating-Circle Nav Bar */}
        <nav
          aria-label="Primary navigation"
          className="hidden min-w-0 items-center justify-center gap-1.5 md:flex lg:gap-2.5"
        >
          {leftGroup.length > 0 && (
            <div className="flex items-center gap-0.5 rounded-full bg-white/95 p-1 shadow-[0_6px_22px_rgba(17,17,21,0.08)] dark:bg-[#16161B]/95 dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
              {leftGroup.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[#52525B] whitespace-nowrap shrink-0 cursor-pointer hover:bg-black/[0.05] hover:text-[#111115] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] dark:text-[#A1A1AA] dark:hover:bg-white/[0.06] dark:hover:text-[#F4F4F5] lg:gap-2 lg:px-3.5 lg:text-[13px]"
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                  {id === 'inbox' && unreadInboxCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10B981] px-1 font-money text-[10px] font-bold tabular-nums text-[#042F2E]">
                      {unreadInboxCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {activeItem && (
            <button
              key={activeItem.id}
              type="button"
              onClick={() => onSelectTab(activeItem.id)}
              aria-current="page"
              aria-label={activeItem.label}
              title={activeItem.label}
              className="animate-vylo-circle-detach group/active inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full bg-[#111115] px-3 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_24px_rgba(17,17,21,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:shadow-[0_8px_26px_rgba(255,255,255,0.14)] lg:h-11 lg:min-w-11 lg:gap-2 lg:px-4 lg:text-[13px]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#111115] dark:bg-[#0B0B0D] dark:text-[#F4F4F5]">
                <activeItem.Icon className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
              </span>
              <span>{activeItem.label}</span>
              {activeItem.id === 'inbox' && unreadInboxCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10B981] px-1 font-money text-[10px] font-bold tabular-nums text-[#042F2E]">
                  {unreadInboxCount}
                </span>
              )}
            </button>
          )}

          {rightGroup.length > 0 && (
            <div className="flex items-center gap-0.5 rounded-full bg-white/95 p-1 shadow-[0_6px_22px_rgba(17,17,21,0.08)] dark:bg-[#16161B]/95 dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
              {rightGroup.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[#52525B] whitespace-nowrap shrink-0 cursor-pointer hover:bg-black/[0.05] hover:text-[#111115] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] dark:text-[#A1A1AA] dark:hover:bg-white/[0.06] dark:hover:text-[#F4F4F5] lg:gap-2 lg:px-3.5 lg:text-[13px]"
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                  {id === 'inbox' && unreadInboxCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10B981] px-1 font-money text-[10px] font-bold tabular-nums text-[#042F2E]">
                      {unreadInboxCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </nav>

        {/* Right: Bag + Seller Profile */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenBag}
            aria-label={`Shopping bag with ${bagCount} items`}
            className="btn-tactile group/bag inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#111115] whitespace-nowrap shrink-0 cursor-pointer shadow-[0_2px_10px_rgba(17,17,21,0.06)] hover:bg-[#ECEEF2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none dark:hover:bg-[#1E1E24] sm:px-4 sm:text-[13px]"
          >
            <ShoppingBag
              className="h-4 w-4 text-[#10B981] transition-transform duration-200 group-hover/bag:-translate-y-0.5"
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Bag</span>
            <span className="font-money text-xs tabular-nums text-[#52525B] dark:text-[#D4D4D8]">
              {bagCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            aria-label="Seller profile and settings"
            aria-current={isProfileActive ? 'page' : undefined}
            title={activeSeller ? `${activeSeller.name} — Profile & Settings` : 'Seller Profile & Settings'}
            className={`btn-tactile inline-flex h-10 items-center gap-2 rounded-full p-1 pr-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] xl:pr-3 ${
              isProfileActive
                ? 'bg-[#10B981] text-[#042F2E]'
                : 'bg-white text-[#111115] shadow-[0_2px_10px_rgba(17,17,21,0.06)] hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none dark:hover:bg-[#1E1E24]'
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${
                isProfileActive
                  ? 'bg-[#042F2E] text-[#F4F4F5]'
                  : 'bg-[#10B981] text-[#042F2E]'
              }`}
            >
              {sellerInitials}
            </span>
            <span className="hidden max-w-[100px] truncate text-xs font-semibold xl:inline">
              {activeSeller?.name ?? 'Profile'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
