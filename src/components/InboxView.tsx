import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarCheck,
  Check,
  CheckCircle2,
  ExternalLink,
  Mail,
  MailOpen,
  MessageSquare,
  Search,
  Send,
  ShoppingBag,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import {
  filterInboxThreads,
  getInboxFilterCounts,
  threadHasPendingOffer,
} from '../data/inbox';
import { formatListingPrice } from '../data/marketplace';
import type {
  InboxRoleFilter,
  InboxStatusFilter,
  InboxThread,
  Product,
  Seller,
} from '../types';

interface InboxViewProps {
  threads: InboxThread[];
  products: Product[];
  sellers: Seller[];
  selectedThreadId: string | null;
  onSelectThread: (threadId: string | null) => void;
  onSendMessage: (threadId: string, text: string, offerAmount?: number) => void;
  onRespondToOffer: (
    threadId: string,
    messageId: string,
    decision: 'accepted' | 'declined'
  ) => void;
  onToggleUnread: (threadId: string) => void;
  onToggleArchive: (threadId: string) => void;
  onToggleMeetup: (threadId: string) => void;
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const BUYING_QUICK_REPLIES = [
  'Is this still available?',
  "What's your best price?",
  'Can we arrange pickup this week?',
];

const SELLING_QUICK_REPLIES = [
  'Yes, still available!',
  'I can ship tracked within 24 hours.',
  'Local pickup works well — what day suits?',
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function InboxView({
  threads,
  products,
  sellers,
  selectedThreadId,
  onSelectThread,
  onSendMessage,
  onRespondToOffer,
  onToggleUnread,
  onToggleArchive,
  onToggleMeetup,
  onInspectProduct,
  onQuickAdd,
}: InboxViewProps) {
  const [roleFilter, setRoleFilter] = useState<InboxRoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<InboxStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const [draftText, setDraftText] = useState('');
  const [showOfferInput, setShowOfferInput] = useState(false);
  const [offerAmountInput, setOfferAmountInput] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const productsMap = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );

  const sellersMap = useMemo(
    () => new Map(sellers.map((seller) => [seller.id, seller])),
    [sellers]
  );

  const counts = useMemo(
    () => getInboxFilterCounts(threads, roleFilter),
    [threads, roleFilter]
  );

  const filteredThreads = useMemo(
    () =>
      filterInboxThreads(threads, productsMap, {
        roleFilter,
        statusFilter,
        query: searchQuery,
      }),
    [threads, productsMap, roleFilter, statusFilter, searchQuery]
  );

  const activeThread = useMemo(() => {
    if (selectedThreadId) {
      const exact = filteredThreads.find((t) => t.id === selectedThreadId);
      if (exact) return exact;
      const anyMatch = threads.find((t) => t.id === selectedThreadId);
      if (anyMatch && filteredThreads.length === 0) return null;
      if (anyMatch && !filteredThreads.some((t) => t.id === anyMatch.id)) {
        return filteredThreads[0] ?? null;
      }
      return anyMatch ?? filteredThreads[0] ?? null;
    }
    return filteredThreads[0] ?? null;
  }, [filteredThreads, selectedThreadId, threads]);

  const activeProduct = activeThread ? productsMap.get(activeThread.productId) : undefined;
  const activeSeller = activeProduct ? sellersMap.get(activeProduct.sellerId) : undefined;
  const activeParticipantAvatar =
    activeThread?.participantAvatarUrl ||
    (activeThread?.role === 'buying'
      ? sellersMap.get(activeThread.participantId)?.logoUrl
      : undefined);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeThread?.id, activeThread?.messages.length]);

  const handleOpenThread = (thread: InboxThread) => {
    onSelectThread(thread.id);
    setMobileShowChat(true);
    setShowOfferInput(false);
    setOfferAmountInput('');
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;

    const parsedOffer =
      showOfferInput && offerAmountInput.trim() !== ''
        ? Number(offerAmountInput)
        : undefined;
    const validOffer =
      parsedOffer !== undefined && Number.isFinite(parsedOffer) && parsedOffer > 0
        ? Math.round(parsedOffer)
        : undefined;

    const cleanText =
      draftText.trim() ||
      (validOffer !== undefined && activeProduct
        ? `Sent an offer of ${formatListingPrice(validOffer, activeProduct.currency)}.`
        : '');

    if (!cleanText) return;

    onSendMessage(activeThread.id, cleanText, validOffer);
    setDraftText('');
    setOfferAmountInput('');
    setShowOfferInput(false);
  };

  const statusChips: Array<{
    id: InboxStatusFilter;
    label: string;
    count?: number;
  }> = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread', count: counts.unreadCount },
    { id: 'offers', label: 'Offers', count: counts.offersCount },
    { id: 'meetup', label: 'Meetup', count: counts.meetupCount },
    { id: 'archived', label: 'Archived', count: counts.archivedCount },
  ];

  const roleTabs: Array<{
    id: InboxRoleFilter;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'All', count: counts.totalActive },
    { id: 'buying', label: 'Buying', count: counts.buyingCount },
    { id: 'selling', label: 'Selling', count: counts.sellingCount },
  ];

  const quickReplies =
    activeThread?.role === 'selling' ? SELLING_QUICK_REPLIES : BUYING_QUICK_REPLIES;

  const activeThumb =
    activeProduct?.images?.[0]?.thumbnailUrl ||
    activeProduct?.images?.[0]?.url ||
    activeProduct?.image ||
    '';

  const canAddToBag =
    Boolean(activeProduct) &&
    (activeProduct?.stock ?? 0) > 0 &&
    activeProduct?.listingStatus !== 'sold' &&
    activeThread?.role === 'buying';

  return (
    <section className="min-w-0 pt-1 sm:pt-3">
      <div className="grid grid-cols-1 gap-4 md:sticky md:top-24 md:h-[calc(100dvh-7rem)] md:min-h-[440px] md:max-h-none md:grid-cols-12">
        {/* Left Pane: Facebook Marketplace Messenger-style Thread List & Filters */}
        <aside
          className={`${
            mobileShowChat ? 'hidden md:flex' : 'flex max-h-[calc(100dvh-144px)] md:max-h-none'
          } min-h-0 min-w-0 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none md:col-span-5 lg:col-span-4`}
        >
          <div className="min-w-0 space-y-3.5 p-3.5 pb-3 sm:p-5 sm:pb-3.5">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                Inbox
              </h1>
              {counts.totalUnread > 0 && (
                <span className="inline-flex shrink-0 items-center rounded-full bg-[#10B981]/15 px-2.5 py-1 font-money text-xs font-semibold tabular-nums text-[#059669] dark:text-[#34D399]">
                  {counts.totalUnread} unread
                </span>
              )}
            </div>

            {/* Search */}
            <div className="relative min-w-0">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages, people, or listings..."
                aria-label="Search inbox conversations"
                className="min-h-[42px] w-full min-w-0 rounded-full bg-[#F0F1F4] pr-9 pl-10 text-xs text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear inbox search"
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#52525B] hover:bg-[#DFE2E8] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-[#2C2C36] dark:hover:text-[#F4F4F5] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Role Tabs: All | Buying | Selling */}
            <div
              role="tablist"
              aria-label="Conversation role filter"
              className="grid grid-cols-3 gap-1 rounded-full bg-[#ECEEF2] p-1 dark:bg-[#111115]"
            >
              {roleTabs.map((tab) => {
                const selected = roleFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setRoleFilter(tab.id)}
                    className={`btn-tactile flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                        : 'text-[#52525B] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-money text-[11px] tabular-nums ${
                        selected ? 'text-white/75 dark:text-[#52525B]' : 'text-[#71717A]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Status Filter Chips */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {statusChips.map((chip) => {
                const active = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setStatusFilter(chip.id)}
                    className={`btn-tactile inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#10B981] font-semibold text-[#042F2E]'
                        : 'bg-[#F0F1F4] text-[#3F3F46] hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#D4D4D8] dark:hover:bg-[#27272F]'
                    }`}
                  >
                    <span>{chip.label}</span>
                    {chip.count !== undefined && chip.count > 0 && (
                      <span
                        className={`font-money text-[11px] tabular-nums ${
                          active ? 'text-[#042F2E]/80' : 'text-[#52525B] dark:text-[#A1A1AA]'
                        }`}
                      >
                        {chip.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Thread Rows */}
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-2.5 pb-3">
            {filteredThreads.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F5F5F7] px-5 py-12 text-center dark:bg-[#1C1C23]">
                <MessageSquare className="h-7 w-7 text-[#71717A]" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                  No conversations match
                </p>
                <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  Try another filter or clear your search query.
                </p>
                {(roleFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('all');
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                    className="btn-tactile mt-4 rounded-full bg-[#ECEEF2] px-4 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#26262F] dark:text-[#F4F4F5] dark:hover:bg-[#31313D]"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              filteredThreads.map((thread) => {
                const product = productsMap.get(thread.productId);
                const participantAvatar =
                  thread.participantAvatarUrl ||
                  (thread.role === 'buying'
                    ? sellersMap.get(thread.participantId)?.logoUrl
                    : undefined);
                const lastMessage = thread.messages[thread.messages.length - 1];
                const isSelected = activeThread?.id === thread.id;
                const hasPending = threadHasPendingOffer(thread);

                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => handleOpenThread(thread)}
                    className={`group flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#10B981] ${
                      isSelected
                        ? 'bg-[#ECEEF2] dark:bg-[#22222B]'
                        : 'bg-transparent hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C23]'
                    }`}
                  >
                    {/* Participant profile avatar */}
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[#ECEEF2] dark:bg-[#25252E]">
                      {participantAvatar ? (
                        <img
                          src={participantAvatar}
                          alt={`${thread.participantName} profile`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                          {getInitials(thread.participantName)}
                        </div>
                      )}
                      {thread.unread && (
                        <span
                          aria-label="Unread conversation"
                          className="absolute top-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-[#10B981] shadow-[0_0_0_2px_#FFFFFF] dark:shadow-[0_0_0_2px_#16161B]"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-sm ${
                            thread.unread
                              ? 'font-bold text-[#111115] dark:text-[#F4F4F5]'
                              : 'font-semibold text-[#27272A] dark:text-[#E4E4E7]'
                          }`}
                        >
                          {thread.participantName}
                        </p>
                        <span className="shrink-0 font-money text-[11px] tabular-nums text-[#71717A]">
                          {thread.updatedAt}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                        <span className="truncate font-medium text-[#3F3F46] dark:text-[#D4D4D8]">
                          {product?.title ?? 'Marketplace Listing'}
                        </span>
                        {product && (
                          <span className="shrink-0 font-money text-[11px] font-semibold tabular-nums text-[#059669] dark:text-[#34D399]">
                            {formatListingPrice(
                              product.price,
                              product.currency,
                              product.attributes?.listingMode
                            )}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-xs ${
                            thread.unread
                              ? 'font-medium text-[#27272A] dark:text-[#E4E4E7]'
                              : 'text-[#52525B] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {lastMessage?.sender === 'me' ? 'You: ' : ''}
                          {lastMessage?.text ?? 'No messages yet'}
                        </p>

                        <div className="flex shrink-0 items-center gap-1">
                          {hasPending && (
                            <span className="rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-semibold text-[#059669] dark:text-[#34D399]">
                              Offer
                            </span>
                          )}
                          {thread.hasMeetup && (
                            <span className="rounded-full bg-[#E4E6EC] px-2 py-0.5 text-[10px] font-medium text-[#3F3F46] dark:bg-[#262631] dark:text-[#D4D4D8]">
                              Meetup
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Active Thread Conversation */}
        <div
          className={`${
            mobileShowChat ? 'flex h-[calc(100dvh-144px)] min-h-[420px] md:h-auto' : 'hidden md:flex'
          } min-h-0 min-w-0 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none md:col-span-7 lg:col-span-8`}
        >
          {!activeThread ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F0F1F4] text-[#059669] dark:bg-[#1E1E25] dark:text-[#34D399]">
                <MessageSquare className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#111115] dark:text-[#F4F4F5]">
                Select a conversation
              </h2>
              <p className="mt-1 max-w-sm text-xs text-[#52525B] dark:text-[#A1A1AA]">
                Choose a thread on the left to review offers, coordinate local pickup, or message a buyer or seller.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Top Header */}
              <div className="flex items-center justify-between gap-2 bg-[#FAFAFC] px-3 py-3 dark:bg-[#1A1A20] sm:gap-3 sm:px-6 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    aria-label="Back to conversations"
                    className="btn-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ECEEF2] text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2C2C36] sm:h-10 sm:w-10 md:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ECEEF2] font-display text-xs font-bold text-[#111115] dark:bg-[#25252E] dark:text-[#F4F4F5]">
                    {activeParticipantAvatar ? (
                      <img
                        src={activeParticipantAvatar}
                        alt={`${activeThread.participantName} profile`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(activeThread.participantName)
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate font-display text-base font-semibold text-[#111115] dark:text-[#F4F4F5]">
                        {activeThread.participantName}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          activeThread.role === 'selling'
                            ? 'bg-[#10B981]/15 text-[#059669] dark:text-[#34D399]'
                            : 'bg-[#ECEEF2] text-[#3F3F46] dark:bg-[#25252E] dark:text-[#D4D4D8]'
                        }`}
                      >
                        {activeThread.role === 'selling' ? 'Buyer' : 'Seller'}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      {activeThread.participantHandle ? `${activeThread.participantHandle} · ` : ''}
                      {activeThread.participantCity}
                    </p>
                  </div>
                </div>

                {/* Thread Actions */}
                <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleUnread(activeThread.id)}
                    title={activeThread.unread ? 'Mark as read' : 'Mark as unread'}
                    aria-label={activeThread.unread ? 'Mark as read' : 'Mark as unread'}
                    className="btn-tactile flex h-8 w-8 items-center justify-center gap-1.5 rounded-full bg-[#ECEEF2] text-xs font-medium text-[#27272A] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#E4E4E7] dark:hover:bg-[#2C2C36] sm:h-9 sm:w-auto sm:px-3"
                  >
                    {activeThread.unread ? (
                      <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span className="hidden lg:inline">
                      {activeThread.unread ? 'Mark read' : 'Mark unread'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleMeetup(activeThread.id)}
                    title={activeThread.hasMeetup ? 'Clear meetup tag' : 'Plan meetup'}
                    aria-label={activeThread.hasMeetup ? 'Clear meetup tag' : 'Plan meetup'}
                    className={`btn-tactile flex h-8 w-8 items-center justify-center gap-1.5 rounded-full text-xs font-medium cursor-pointer sm:h-9 sm:w-auto sm:px-3 ${
                      activeThread.hasMeetup
                        ? 'bg-[#10B981]/20 text-[#059669] dark:text-[#34D399]'
                        : 'bg-[#ECEEF2] text-[#27272A] hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#E4E4E7] dark:hover:bg-[#2C2C36]'
                    }`}
                  >
                    <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">Meetup</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleArchive(activeThread.id)}
                    title={activeThread.archived ? 'Restore from archive' : 'Archive chat'}
                    aria-label={activeThread.archived ? 'Restore from archive' : 'Archive chat'}
                    className="btn-tactile flex h-8 w-8 items-center justify-center gap-1.5 rounded-full bg-[#ECEEF2] text-xs font-medium text-[#27272A] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#E4E4E7] dark:hover:bg-[#2C2C36] sm:h-9 sm:w-auto sm:px-3"
                  >
                    {activeThread.archived ? (
                      <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span className="hidden xl:inline">
                      {activeThread.archived ? 'Restore' : 'Archive'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Pinned Listing Context Strip */}
              {activeProduct && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#F2F3F6] px-3.5 py-2.5 dark:bg-[#121216] sm:gap-3 sm:px-6 sm:py-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="w-10 shrink-0 aspect-[3/4] overflow-hidden rounded-lg bg-[#ECEEF2] dark:bg-[#222229]">
                      {activeThumb && (
                        <img
                          src={activeThumb}
                          alt={activeProduct.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">
                        {activeProduct.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        <span className="shrink-0 font-money font-semibold tabular-nums text-[#059669] dark:text-[#34D399]">
                          {formatListingPrice(
                            activeProduct.price,
                            activeProduct.currency,
                            activeProduct.attributes?.listingMode
                          )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">
                          {activeProduct.condition}
                          {activeSeller ? ` · ${activeSeller.city}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectProduct(activeProduct)}
                      className="btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-[#111115] shadow-[0_1px_2px_rgba(17,17,21,0.04)] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:shadow-none dark:hover:bg-[#272730]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View Listing</span>
                    </button>

                    {canAddToBag && (
                      <button
                        type="button"
                        onClick={() => onQuickAdd(activeProduct)}
                        className="btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add to Bag</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Meetup Plan Banner */}
              {activeThread.hasMeetup && (
                <div className="flex items-center gap-2 bg-[#10B981]/12 px-4 py-2 text-xs font-medium text-[#059669] dark:text-[#34D399] sm:px-6">
                  <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{activeThread.meetupNote || 'Local pickup / meetup marked on this thread'}</span>
                </div>
              )}

              {/* Messages Stream */}
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
                {activeThread.messages.map((msg) => {
                  const isMe = msg.sender === 'me';
                  const offer = msg.offer;
                  const canRespondOffer =
                    Boolean(offer) && !isMe && offer?.status === 'pending';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[75%] ${
                          isMe
                            ? 'rounded-br-md bg-[#10B981] font-medium text-[#042F2E]'
                            : 'rounded-bl-md bg-[#F0F1F4] text-[#111115] dark:bg-[#22222A] dark:text-[#F4F4F5]'
                        }`}
                      >
                        {offer && (
                          <div
                            className={`mb-2 rounded-xl px-3 py-2.5 ${
                              isMe
                                ? 'bg-[#042F2E]/15'
                                : 'bg-white dark:bg-[#16161B]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-4">
                              <span
                                className={`text-[11px] font-semibold ${
                                  isMe ? 'text-[#042F2E]' : 'text-[#52525B] dark:text-[#A1A1AA]'
                                }`}
                              >
                                Offer
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  offer.status === 'accepted'
                                    ? 'bg-[#10B981]/20 text-[#059669] dark:text-[#34D399]'
                                    : offer.status === 'declined'
                                      ? 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#F87171]/20 dark:text-[#FCA5A5]'
                                      : isMe
                                        ? 'bg-[#042F2E]/20 text-[#042F2E]'
                                        : 'bg-[#ECEEF2] text-[#27272A] dark:bg-[#272730] dark:text-[#E4E4E7]'
                                }`}
                              >
                                {offer.status === 'accepted' && (
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                )}
                                {offer.status === 'declined' && (
                                  <XCircle className="h-3 w-3" aria-hidden="true" />
                                )}
                                {offer.status === 'pending'
                                  ? 'Pending'
                                  : offer.status === 'accepted'
                                    ? 'Accepted'
                                    : 'Declined'}
                              </span>
                            </div>
                            <p
                              className={`mt-1 font-money text-lg font-bold tabular-nums ${
                                isMe ? 'text-[#042F2E]' : 'text-[#111115] dark:text-[#F4F4F5]'
                              }`}
                            >
                              {formatListingPrice(offer.amount, offer.currency)}
                            </p>

                            {canRespondOffer && (
                              <div className="mt-2.5 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRespondToOffer(activeThread.id, msg.id, 'accepted')
                                  }
                                  className="btn-tactile inline-flex min-h-[32px] flex-1 items-center justify-center gap-1 rounded-full bg-[#10B981] px-3 py-1 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Accept</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRespondToOffer(activeThread.id, msg.id, 'declined')
                                  }
                                  className="btn-tactile inline-flex min-h-[32px] flex-1 items-center justify-center gap-1 rounded-full bg-[#ECEEF2] px-3 py-1 text-xs font-medium text-[#27272A] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#272730] dark:text-[#E4E4E7] dark:hover:bg-[#33333E]"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Decline</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <p>{msg.text}</p>
                      </div>

                      <span className="mt-1 px-1 font-money text-[10px] tabular-nums text-[#71717A]">
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies + Composer */}
              <div className="min-w-0 bg-[#FAFAFC] px-3.5 py-3 dark:bg-[#1A1A20] sm:px-6 sm:py-3.5">
                <div className="no-scrollbar mb-2.5 flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5">
                  {quickReplies.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => setDraftText(reply)}
                      className="btn-tactile shrink-0 rounded-full bg-[#ECEEF2] px-3 py-1.5 text-[11px] font-medium text-[#3F3F46] whitespace-nowrap cursor-pointer hover:bg-[#DFE2E8] hover:text-[#111115] dark:bg-[#22222A] dark:text-[#D4D4D8] dark:hover:bg-[#2C2C36] dark:hover:text-[#F4F4F5]"
                    >
                      {reply}
                    </button>
                  ))}
                </div>

                {showOfferInput && (
                  <div className="mb-2.5 flex min-w-0 items-center gap-2 rounded-2xl bg-[#ECEEF2] p-2 dark:bg-[#121216]">
                    <Tag className="ml-1.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                    <span className="shrink-0 font-money text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                      {activeProduct?.currency ?? 'USD'}
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={offerAmountInput}
                      onChange={(e) => setOfferAmountInput(e.target.value)}
                      placeholder={
                        activeProduct
                          ? `Enter offer (listed ${activeProduct.price})`
                          : 'Enter offer amount'
                      }
                      aria-label="Offer amount"
                      className="min-h-[36px] min-w-0 flex-1 bg-transparent font-money text-xs font-medium tabular-nums text-[#111115] placeholder:text-[#71717A] focus:outline-none dark:text-[#F4F4F5]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setShowOfferInput(false);
                        setOfferAmountInput('');
                      }}
                      aria-label="Cancel offer"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-[#DFE2E8] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-[#25252E] dark:hover:text-[#F4F4F5] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleComposerSubmit} className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOfferInput((prev) => !prev)}
                    aria-label="Attach price offer"
                    className={`btn-tactile inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium cursor-pointer sm:px-3.5 ${
                      showOfferInput
                        ? 'bg-[#10B981]/20 text-[#059669] dark:text-[#34D399]'
                        : 'bg-[#ECEEF2] text-[#27272A] hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#E4E4E7] dark:hover:bg-[#2C2C36]'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Offer</span>
                  </button>

                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={`Message ${activeThread.participantName}...`}
                    aria-label={`Message ${activeThread.participantName}`}
                    className="min-h-[42px] min-w-0 flex-1 rounded-full bg-[#F0F1F4] px-3.5 text-xs text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#22222A] dark:text-[#F4F4F5] dark:focus:bg-[#292933] sm:px-4 sm:text-sm"
                  />

                  <button
                    type="submit"
                    aria-label="Send message"
                    className="btn-tactile flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#10B981] text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
