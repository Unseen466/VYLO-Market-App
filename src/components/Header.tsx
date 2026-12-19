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

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; Icon: typeof Compass }> = [
  { id: 'marketplace', label: 'Explore', Icon: Compass },
  { id: 'categories', label: 'Categories', Icon: LayoutGrid },
  { id: 'inbox', label: 'Messages', Icon: MessageSquare },
  { id: 'seller', label: 'Studio', Icon: LayoutGrid },
  { id: 'saved', label: 'Saved', Icon: Bookmark },
  { id: 'create', label: 'Sell', Icon: Plus },
];

function getInitials(name?: string): string {
  if (!name) return 'V';
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'V';
}

export function Header({
  activeTab,
  onSelectTab,
  bagCount,
  unreadInboxCount,
  activeSeller,
  onOpenBag,
}: HeaderProps) {
  const isProfileActive = activeTab === 'profile';

  return (
    <header className="vylo-site-header sticky top-0 z-30">
      <div className="vylo-header-inner mx-auto flex h-[62px] max-w-[1680px] items-center gap-5 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('marketplace')}
          aria-label="VYLO home"
          className="vylo-brand inline-flex shrink-0 items-center gap-2.5 text-[#202A26] cursor-pointer"
        >
          <img src="/vylo-icon.svg" alt="" className="h-8 w-8 rounded-lg object-cover" />
          <span className="font-display text-[21px] font-bold tracking-[-0.055em]">VYLO</span>
        </button>

        <nav aria-label="Primary navigation" className="hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`vylo-nav-link relative inline-flex h-11 items-center gap-2 px-3.5 text-[13px] font-medium transition-colors cursor-pointer ${active ? 'vylo-nav-link-active' : ''}`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
                {id === 'inbox' && unreadInboxCount > 0 && (
                  <span className="vylo-unread-count">{unreadInboxCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenBag}
            aria-label={`Shopping bag with ${bagCount} items`}
            className="vylo-header-action inline-flex h-10 items-center gap-2 px-2.5 text-sm cursor-pointer"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
            <span className="hidden text-[13px] font-medium sm:inline">Bag</span>
            <span className="vylo-bag-count">{bagCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            aria-label="Seller profile and settings"
            aria-current={isProfileActive ? 'page' : undefined}
            title={activeSeller ? `${activeSeller.name} — Profile & Settings` : 'Profile & Settings'}
            className={`vylo-profile-button inline-flex h-10 items-center gap-2 px-1.5 cursor-pointer ${isProfileActive ? 'is-active' : ''}`}
          >
            <span className="vylo-avatar">{getInitials(activeSeller?.name)}</span>
            <span className="hidden max-w-[110px] truncate pr-1 text-[13px] font-medium xl:inline">
              {activeSeller?.name ?? 'Profile'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
