-- Rent for 6 months or 1 year, and a way to report a listing. Adds only; nothing is removed.
-- 'month' stays valid so the version that is live today keeps working. The new app no longer offers it.
alter table public.listings drop constraint if exists listings_price_period_check;
alter table public.listings add constraint listings_price_period_check check (price_period in ('month', '6 months', 'year'));

create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('fake', 'wrong_info', 'already_rented', 'asked_for_money', 'other')),
  details text check (details is null or char_length(details) <= 500),
  created_at timestamptz not null default now(),
  unique (listing_id, reporter_id)
);
create index if not exists listing_reports_reporter on public.listing_reports(reporter_id);
alter table public.listing_reports enable row level security;
-- People can send a report. Nobody can read them through the app: they are reviewed in the Supabase dashboard.
create policy "report send" on public.listing_reports for insert to authenticated with check (reporter_id = (select auth.uid()));
revoke all on public.listing_reports from anon, authenticated;
grant insert (listing_id, reason, details) on public.listing_reports to authenticated;

create index if not exists favorites_listing on public.favorites(listing_id);
create index if not exists viewings_listing on public.viewings(listing_id);
create index if not exists messages_sender on public.messages(sender_id);
