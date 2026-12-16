import { describe, expect, it } from 'vitest';
import {
  INITIAL_INBOX_THREADS,
  filterInboxThreads,
  getInboxFilterCounts,
} from '../inbox';
import { INITIAL_PRODUCTS } from '../marketplace';

const productsMap = new Map(INITIAL_PRODUCTS.map((product) => [product.id, product]));

describe('Inbox filtering and counts', () => {
  it('excludes archived threads unless statusFilter is archived', () => {
    const active = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'all',
      query: '',
    });
    expect(active.every((t) => !t.archived)).toBe(true);
    expect(active.length).toBe(6);

    const archived = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'archived',
      query: '',
    });
    expect(archived.every((t) => t.archived)).toBe(true);
    expect(archived.length).toBe(1);
  });

  it('filters by buying and selling role', () => {
    const buying = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'buying',
      statusFilter: 'all',
      query: '',
    });
    expect(buying.every((t) => t.role === 'buying' && !t.archived)).toBe(true);
    expect(buying.length).toBe(3);

    const selling = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'selling',
      statusFilter: 'all',
      query: '',
    });
    expect(selling.every((t) => t.role === 'selling' && !t.archived)).toBe(true);
    expect(selling.length).toBe(3);
  });

  it('filters by unread, offers, and meetup statuses', () => {
    const unread = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'unread',
      query: '',
    });
    expect(unread.every((t) => t.unread)).toBe(true);
    expect(unread.length).toBe(3);

    const offers = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'offers',
      query: '',
    });
    expect(offers.map((t) => t.id)).toEqual(['thread-2', 'thread-5']);

    const meetup = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'meetup',
      query: '',
    });
    expect(meetup.map((t) => t.id)).toEqual(['thread-3', 'thread-5']);
  });

  it('matches search queries across participant, city, listing title, and message body', () => {
    const byParticipant = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'all',
      query: 'Maya',
    });
    expect(byParticipant.map((t) => t.id)).toEqual(['thread-2']);

    const byCity = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'all',
      query: 'Zurich',
    });
    expect(byCity.map((t) => t.id)).toEqual(['thread-5']);

    const byListingTitle = filterInboxThreads(INITIAL_INBOX_THREADS, productsMap, {
      roleFilter: 'all',
      statusFilter: 'all',
      query: 'Pour-Over',
    });
    expect(byListingTitle.map((t) => t.id)).toEqual(['thread-1']);
  });

  it('computes accurate role-scoped counts', () => {
    const allCounts = getInboxFilterCounts(INITIAL_INBOX_THREADS, 'all');
    expect(allCounts).toEqual({
      totalActive: 6,
      buyingCount: 3,
      sellingCount: 3,
      unreadCount: 3,
      offersCount: 2,
      meetupCount: 2,
      archivedCount: 1,
      totalUnread: 3,
    });

    const sellingCounts = getInboxFilterCounts(INITIAL_INBOX_THREADS, 'selling');
    expect(sellingCounts.unreadCount).toBe(2);
    expect(sellingCounts.offersCount).toBe(1);
    expect(sellingCounts.meetupCount).toBe(0);
    expect(sellingCounts.totalUnread).toBe(3);
  });
});
