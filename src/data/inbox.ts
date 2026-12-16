import type {
  InboxRoleFilter,
  InboxStatusFilter,
  InboxThread,
  Product,
} from '../types';

export const INITIAL_INBOX_THREADS: InboxThread[] = [
  {
    id: 'thread-1',
    role: 'buying',
    productId: 'prod-pour-over',
    participantId: 'seller-kuro',
    participantName: 'Kenji Takahashi',
    participantHandle: '@kurokiln',
    participantCity: 'Kyoto, Japan',
    unread: true,
    archived: false,
    updatedAt: '12m ago',
    messages: [
      {
        id: 'm-101',
        sender: 'me',
        senderName: 'You',
        text: 'Hi Kenji, is the Warm Sand 500ml pour-over carafe from batch #19 still available?',
        timestamp: '10:14 AM',
      },
      {
        id: 'm-102',
        sender: 'them',
        senderName: 'Kenji Takahashi',
        text: 'Yes, we have two left from this morning’s kiln unloading. Both include the matching stoneware dripper.',
        timestamp: '10:21 AM',
      },
      {
        id: 'm-103',
        sender: 'them',
        senderName: 'Kenji Takahashi',
        text: 'Happy to pack it with insured EMS shipping today if you want me to hold one for you.',
        timestamp: '10:22 AM',
      },
    ],
  },
  {
    id: 'thread-2',
    role: 'selling',
    productId: 'prod-analog-synth',
    participantId: 'buyer-maya',
    participantName: 'Maya Lindqvist',
    participantHandle: '@mayasound',
    participantCity: 'Stockholm, Sweden',
    unread: true,
    archived: false,
    updatedAt: '34m ago',
    messages: [
      {
        id: 'm-201',
        sender: 'them',
        senderName: 'Maya Lindqvist',
        text: 'Hi! Love the walnut side cheeks on the M-1 synth. Does it come with the original USB-C MIDI cable and power supply?',
        timestamp: '9:42 AM',
      },
      {
        id: 'm-202',
        sender: 'me',
        senderName: 'You',
        text: 'Hi Maya — yes, includes original braided USB-C cable, EU/UK power adapter, and calibration card.',
        timestamp: '9:48 AM',
      },
      {
        id: 'm-203',
        sender: 'them',
        senderName: 'Maya Lindqvist',
        text: 'Amazing. Would you accept an offer of $440 shipped within Europe?',
        timestamp: '9:55 AM',
        offer: {
          amount: 440,
          currency: 'USD',
          status: 'pending',
        },
      },
    ],
  },
  {
    id: 'thread-3',
    role: 'buying',
    productId: 'prod-linen-jacket',
    participantId: 'seller-nord',
    participantName: 'Maja Lindholm',
    participantHandle: '@ateliernord',
    participantCity: 'Copenhagen, Denmark',
    unread: false,
    archived: false,
    hasMeetup: true,
    meetupNote: 'Pickup Sat 2:00 PM · Vesterbro Studio',
    updatedAt: '2h ago',
    messages: [
      {
        id: 'm-301',
        sender: 'me',
        senderName: 'You',
        text: 'Hi Maja, can I try the Medium ecru overshirt at your Vesterbro studio on Saturday?',
        timestamp: 'Yesterday',
      },
      {
        id: 'm-302',
        sender: 'them',
        senderName: 'Maja Lindholm',
        text: 'Of course! I have set a Medium aside for you. Saturday at 2:00 PM works great.',
        timestamp: '8:30 AM',
      },
    ],
  },
  {
    id: 'thread-4',
    role: 'selling',
    productId: 'prod-waxed-trench',
    participantId: 'buyer-lucas',
    participantName: 'Lucas Moreau',
    participantHandle: '@lucasm',
    participantCity: 'Lyon, France',
    unread: true,
    archived: false,
    updatedAt: '3h ago',
    messages: [
      {
        id: 'm-401',
        sender: 'them',
        senderName: 'Lucas Moreau',
        text: 'Hi, is the UK 38 Scottish waxed trench still available? Also wondering if it fits over a heavy knit.',
        timestamp: '7:18 AM',
      },
    ],
  },
  {
    id: 'thread-5',
    role: 'buying',
    productId: 'prod-rangefinder-camera',
    participantId: 'seller-veloce',
    participantName: 'Matteo Conti',
    participantHandle: '@studioveloce',
    participantCity: 'Zurich, Switzerland',
    unread: false,
    archived: false,
    hasMeetup: true,
    meetupNote: 'Optical check & pickup · Zurich Kreis 4',
    updatedAt: 'Yesterday',
    messages: [
      {
        id: 'm-501',
        sender: 'me',
        senderName: 'You',
        text: 'Hi Matteo, would you take $1,120 if I collect directly in Zurich this week?',
        timestamp: 'Yesterday',
        offer: {
          amount: 1120,
          currency: 'USD',
          status: 'accepted',
        },
      },
      {
        id: 'm-502',
        sender: 'them',
        senderName: 'Matteo Conti',
        text: 'Accepted! You can test the rangefinder patch and shutter speeds on our bench when you stop by.',
        timestamp: 'Yesterday',
      },
    ],
  },
  {
    id: 'thread-6',
    role: 'selling',
    productId: 'prod-custom-mech-keyboard',
    participantId: 'buyer-sora',
    participantName: 'Sora Kim',
    participantHandle: '@sorak',
    participantCity: 'Seoul, South Korea',
    unread: false,
    archived: false,
    updatedAt: '2d ago',
    messages: [
      {
        id: 'm-601',
        sender: 'them',
        senderName: 'Sora Kim',
        text: 'Which switch set has the deeper acoustic profile — the Tactile Silent or Linear Oil Kings?',
        timestamp: '2d ago',
      },
      {
        id: 'm-602',
        sender: 'me',
        senderName: 'You',
        text: 'Linear Oil Kings give a warm, deep thock on the brass weight plate; Tactile Silent is near-whisper for shared desks.',
        timestamp: '2d ago',
      },
    ],
  },
  {
    id: 'thread-7',
    role: 'buying',
    productId: 'prod-leather-bag',
    participantId: 'seller-marche',
    participantName: 'Elena Rossi',
    participantHandle: '@bottegamarchesi',
    participantCity: 'Florence, Italy',
    unread: false,
    archived: true,
    updatedAt: '1w ago',
    messages: [
      {
        id: 'm-701',
        sender: 'me',
        senderName: 'You',
        text: 'Thank you Elena, the weekender arrived today and the vegetable-tanned bridle straps look incredible.',
        timestamp: '1w ago',
      },
      {
        id: 'm-702',
        sender: 'them',
        senderName: 'Elena Rossi',
        text: 'So glad it reached you safely! Enjoy the patina over the years.',
        timestamp: '1w ago',
      },
    ],
  },
];

export function threadHasOffer(thread: InboxThread): boolean {
  return thread.messages.some((m) => Boolean(m.offer));
}

export function threadHasPendingOffer(thread: InboxThread): boolean {
  return thread.messages.some((m) => m.offer?.status === 'pending');
}

export function filterInboxThreads(
  threads: InboxThread[],
  productsMap: Map<string, Product>,
  options: {
    roleFilter: InboxRoleFilter;
    statusFilter: InboxStatusFilter;
    query: string;
  }
): InboxThread[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return threads.filter((thread) => {
    if (options.statusFilter === 'archived') {
      if (!thread.archived) return false;
    } else if (thread.archived) {
      return false;
    }

    if (options.roleFilter !== 'all' && thread.role !== options.roleFilter) {
      return false;
    }

    if (options.statusFilter === 'unread' && !thread.unread) {
      return false;
    }
    if (options.statusFilter === 'offers' && !threadHasOffer(thread)) {
      return false;
    }
    if (options.statusFilter === 'meetup' && !thread.hasMeetup) {
      return false;
    }

    if (normalizedQuery) {
      const product = productsMap.get(thread.productId);
      const haystack = [
        thread.participantName,
        thread.participantHandle ?? '',
        thread.participantCity,
        product?.title ?? '',
        ...thread.messages.map((m) => m.text),
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}

export function getInboxFilterCounts(
  threads: InboxThread[],
  roleFilter: InboxRoleFilter
): {
  totalActive: number;
  buyingCount: number;
  sellingCount: number;
  unreadCount: number;
  offersCount: number;
  meetupCount: number;
  archivedCount: number;
  totalUnread: number;
} {
  const activeThreads = threads.filter((t) => !t.archived);
  const roleScopedActive =
    roleFilter === 'all' ? activeThreads : activeThreads.filter((t) => t.role === roleFilter);

  return {
    totalActive: activeThreads.length,
    buyingCount: activeThreads.filter((t) => t.role === 'buying').length,
    sellingCount: activeThreads.filter((t) => t.role === 'selling').length,
    unreadCount: roleScopedActive.filter((t) => t.unread).length,
    offersCount: roleScopedActive.filter((t) => threadHasOffer(t)).length,
    meetupCount: roleScopedActive.filter((t) => Boolean(t.hasMeetup)).length,
    archivedCount: threads.filter(
      (t) => t.archived && (roleFilter === 'all' || t.role === roleFilter)
    ).length,
    totalUnread: activeThreads.filter((t) => t.unread).length,
  };
}
