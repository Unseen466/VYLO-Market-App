import { Compass, Layers, LayoutGrid, MessageSquare, Plus } from 'lucide-react';
import type { ActiveTab } from './Header';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  unreadInboxCount: number;
  onSelectTab: (tab: ActiveTab) => void;
}

const MOBILE_TABS: Array<{
  id: ActiveTab;
  label: string;
  Icon: typeof Compass;
}> = [
  { id: 'marketplace', label: 'Explore', Icon: Compass },
  { id: 'categories', label: 'Categories', Icon: Layers },
  { id: 'create', label: 'Create', Icon: Plus },
  { id: 'inbox', label: 'Inbox', Icon: MessageSquare },
  { id: 'seller', label: 'Studio', Icon: LayoutGrid },
];

export function MobileBottomNav({
  activeTab,
  unreadInboxCount,
  onSelectTab,
}: MobileBottomNavProps) {
  const activeIndex = MOBILE_TABS.findIndex((tab) => tab.id === activeTab);
  const leftGroup = activeIndex >= 0 ? MOBILE_TABS.slice(0, activeIndex) : MOBILE_TABS;
  const activeItem = activeIndex >= 0 ? MOBILE_TABS[activeIndex] : null;
  const rightGroup = activeIndex >= 0 ? MOBILE_TABS.slice(activeIndex + 1) : [];

  return (
    <nav
      aria-label="Mobile navigation dock"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex items-center justify-center px-2.5 pb-safe sm:px-4 md:hidden"
    >
      <div className="pointer-events-auto flex max-w-full items-center justify-center gap-1.5 sm:gap-2.5">
        {leftGroup.length > 0 && (
          <div className="flex h-[48px] items-center gap-0.5 rounded-full bg-white/95 px-1.5 shadow-[0_10px_30px_rgba(17,17,21,0.14)] backdrop-blur-xl dark:bg-[#16161B]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.7)] sm:h-[52px] sm:gap-1 sm:px-2">
            {leftGroup.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-label={label}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#52525B] transition-transform duration-150 active:scale-90 hover:text-[#111115] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38BFA0] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] sm:h-11 sm:w-11"
              >
                <Icon className="h-5 w-5 stroke-[1.85] sm:h-[21px] sm:w-[21px]" aria-hidden="true" />
                {id === 'inbox' && unreadInboxCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#38BFA0]"
                  />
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
            aria-label={activeItem.label}
            aria-current="page"
            className="animate-vylo-circle-detach relative flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[#38BFA0] text-[#042F2E] shadow-[0_10px_28px_rgba(17,17,21,0.22)] active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BFA0] dark:bg-[#38BFA0] dark:text-[#042F2E] dark:shadow-[0_12px_32px_rgba(0,0,0,0.75)] sm:h-[54px] sm:w-[54px]"
          >
            <activeItem.Icon className="h-5 w-5 stroke-[2.3] sm:h-[22px] sm:w-[22px]" aria-hidden="true" />
            {activeItem.id === 'inbox' && unreadInboxCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#042F2E] sm:top-2.5 sm:right-2.5"
              />
            )}
          </button>
        )}

        {rightGroup.length > 0 && (
          <div className="flex h-[48px] items-center gap-0.5 rounded-full bg-white/95 px-1.5 shadow-[0_10px_30px_rgba(17,17,21,0.14)] backdrop-blur-xl dark:bg-[#16161B]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.7)] sm:h-[52px] sm:gap-1 sm:px-2">
            {rightGroup.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-label={label}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#52525B] transition-transform duration-150 active:scale-90 hover:text-[#111115] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38BFA0] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] sm:h-11 sm:w-11"
              >
                <Icon className="h-5 w-5 stroke-[1.85] sm:h-[21px] sm:w-[21px]" aria-hidden="true" />
                {id === 'inbox' && unreadInboxCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#38BFA0]"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
