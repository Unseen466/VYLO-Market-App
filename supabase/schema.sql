-- VYLO Global Marketplace — Supabase Schema & Row Level Security
-- Run this script once in your Supabase.com SQL Editor.

-- 1. Sellers / Studios
create table if not exists public.sellers (
  id text primary key,
  owner_id uuid references auth.users(id) on delete set null,
  name text not null,
  handle text not null,
  city text not null,
  country text not null,
  specialty text not null default '',
  rating numeric not null default 5.0,
  review_count integer not null default 0,
  followers integer not null default 0,
  verified_since text not null default '2026',
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Marketplace Listings
create table if not exists public.products (
  id text primary key,
  sku text not null,
  title text not null,
  category text not null,
  category_id text not null,
  price numeric not null default 0,
  currency text not null default 'USD',
  condition text not null default 'Like new',
  listing_status text not null default 'active',
  seller_id text not null references public.sellers(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete set null,
  origin text not null default '',
  materials jsonb not null default '[]'::jsonb,
  variants jsonb not null default '["Standard"]'::jsonb,
  stock integer not null default 1,
  is_one_time_sale boolean not null default false,
  rating numeric not null default 5.0,
  likes integer not null default 0,
  status_tag text,
  image text not null default '',
  images jsonb not null default '[]'::jsonb,
  description text not null default '',
  keywords jsonb not null default '[]'::jsonb,
  attributes jsonb not null default '{}'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_status_idx on public.products (listing_status);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_seller_idx on public.products (seller_id);

-- 3. Saved Items (per authenticated user)
create table if not exists public.saved_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- 4. Followed Sellers (per authenticated user)
create table if not exists public.followed_sellers (
  user_id uuid not null references auth.users(id) on delete cascade,
  seller_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, seller_id)
);

-- 5. Orders / Reservation Inquiries
create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  customer_name text not null,
  shipping_city text not null,
  market_region text not null default 'EU',
  reservation_type text not null default 'Inquiry Reservation',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  shipping numeric not null default 0,
  total numeric not null default 0
);

-- 6. Inbox Threads
create table if not exists public.inbox_threads (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'buying',
  product_id text not null,
  participant_id text not null,
  participant_name text not null,
  participant_handle text,
  participant_city text not null default '',
  unread boolean not null default false,
  archived boolean not null default false,
  has_meetup boolean not null default false,
  meetup_note text,
  updated_at text not null default 'Just now',
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 7. User Preferences (Theme, Seller Settings, Browsing History)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark',
  seller_settings jsonb not null default '{}'::jsonb,
  recently_viewed_ids jsonb not null default '[]'::jsonb,
  history_paused boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.sellers enable row level security;
alter table public.products enable row level security;
alter table public.saved_items enable row level security;
alter table public.followed_sellers enable row level security;
alter table public.orders enable row level security;
alter table public.inbox_threads enable row level security;
alter table public.user_preferences enable row level security;

-- Sellers policies
drop policy if exists "Public can read sellers" on public.sellers;
create policy "Public can read sellers"
  on public.sellers for select
  using (true);

drop policy if exists "Authenticated users can insert own sellers" on public.sellers;
create policy "Authenticated users can insert own sellers"
  on public.sellers for insert
  to authenticated
  with check (owner_id = auth.uid() or owner_id is null);

drop policy if exists "Owners can update sellers" on public.sellers;
create policy "Owners can update sellers"
  on public.sellers for update
  to authenticated
  using (owner_id = auth.uid() or owner_id is null)
  with check (owner_id = auth.uid() or owner_id is null);

-- Products policies
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  using (listing_status = 'active' or owner_id = auth.uid() or owner_id is null);

drop policy if exists "Authenticated users can insert products" on public.products;
create policy "Authenticated users can insert products"
  on public.products for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "Owners can update products" on public.products;
create policy "Owners can update products"
  on public.products for update
  to authenticated
  using (owner_id = auth.uid() or owner_id is null)
  with check (owner_id = auth.uid() or owner_id is null);

drop policy if exists "Owners can delete products" on public.products;
create policy "Owners can delete products"
  on public.products for delete
  to authenticated
  using (owner_id = auth.uid());

-- Saved items policies
drop policy if exists "Users manage own saved items" on public.saved_items;
create policy "Users manage own saved items"
  on public.saved_items for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Followed sellers policies
drop policy if exists "Users manage own followed sellers" on public.followed_sellers;
create policy "Users manage own followed sellers"
  on public.followed_sellers for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Orders policies
drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users insert own orders" on public.orders;
create policy "Users insert own orders"
  on public.orders for insert
  to authenticated
  with check (user_id = auth.uid());

-- Inbox threads policies
drop policy if exists "Users manage own inbox threads" on public.inbox_threads;
create policy "Users manage own inbox threads"
  on public.inbox_threads for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- User preferences policies
drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences"
  on public.user_preferences for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 8. Storefront branding extensions on sellers & scheduling/promotion metadata on products
alter table public.sellers
  add column if not exists seller_type text not null default 'individual',
  add column if not exists primary_category_id text,
  add column if not exists logo_url text,
  add column if not exists banner_url text;

alter table public.products
  add column if not exists scheduled_publish_at timestamptz,
  add column if not exists promotion_label text;

-- 9. Unified Personal Profiles
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  username text not null default '',
  avatar_url text,
  country text not null default 'United States',
  country_code text not null default 'US',
  language text not null default 'English',
  currency text not null default 'USD',
  updated_at timestamptz not null default now()
);

-- 10. Multi-step Onboarding Progress
create table if not exists public.onboarding_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'not_started',
  current_step text not null default 'welcome',
  completed_steps jsonb not null default '[]'::jsonb,
  skipped_steps jsonb not null default '[]'::jsonb,
  intent text not null default 'both',
  interest_category_ids jsonb not null default '[]'::jsonb,
  seller_type text not null default 'individual',
  store_name text not null default '',
  store_description text not null default '',
  store_logo_url text,
  store_category_id text not null default 'other_misc',
  store_location text not null default '',
  store_banner_url text,
  selected_plan_id text not null default 'free',
  updated_at timestamptz not null default now()
);

-- 11. Seller Memberships & Subscriptions
create table if not exists public.seller_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier_id text not null default 'free',
  billing_interval text not null default 'monthly',
  status text not null default 'active',
  currency text not null default 'USD',
  country_code text not null default 'US',
  provider_id text not null default 'stripe',
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  payment_method_summary text,
  billing_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
alter table public.onboarding_states enable row level security;
alter table public.seller_subscriptions enable row level security;

drop policy if exists "Users manage own user profile" on public.user_profiles;
create policy "Users manage own user profile"
  on public.user_profiles for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage own onboarding state" on public.onboarding_states;
create policy "Users manage own onboarding state"
  on public.onboarding_states for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users read own subscription" on public.seller_subscriptions;
create policy "Users read own subscription"
  on public.seller_subscriptions for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users upsert own subscription" on public.seller_subscriptions;
create policy "Users upsert own subscription"
  on public.seller_subscriptions for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 12. Server-side Active Listing Limit Enforcement (Free: 20, Plus: 150, Business: 1000)
create or replace function public.enforce_active_listing_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tier text;
  v_limit integer;
  v_active_count integer;
  v_was_active boolean := false;
begin
  if new.owner_id is null or new.listing_status <> 'active' or new.stock <= 0 then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    v_was_active := (old.listing_status = 'active' and old.stock > 0);
    if v_was_active then
      return new;
    end if;
  end if;

  select tier_id into v_tier
  from public.seller_subscriptions
  where user_id = new.owner_id;

  v_tier := coalesce(v_tier, 'free');
  v_limit := case v_tier
    when 'plus' then 150
    when 'business' then 1000
    when 'enterprise' then null
    else 20
  end;

  if v_limit is null then
    return new;
  end if;

  select count(*) into v_active_count
  from public.products
  where owner_id = new.owner_id
    and listing_status = 'active'
    and stock > 0
    and id <> new.id;

  if v_active_count >= v_limit then
    raise exception 'Active listing limit (% for % plan) reached. Save as draft or upgrade plan.', v_limit, v_tier;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_active_listing_limit on public.products;
create trigger trg_enforce_active_listing_limit
  before insert or update on public.products
  for each row
  execute function public.enforce_active_listing_limit();

