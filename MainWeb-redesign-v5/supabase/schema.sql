create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  phone text check (phone is null or char_length(phone) <= 40),
  services text[] not null default '{}' check (cardinality(services) <= 6),
  message text not null check (char_length(message) between 10 and 4000),
  privacy_notice_version text not null check (char_length(privacy_notice_version) <= 20),
  status text not null default 'new' check (status in ('new','contacted','closed','spam'))
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  author_name text not null check (char_length(author_name) between 2 and 80),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 1500),
  publish_consent boolean not null check (publish_consent),
  approved boolean not null default false,
  source text not null default 'web' check (source in ('web','google'))
);

create table public.consent_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  visitor_id uuid not null,
  policy_version text not null check (char_length(policy_version) <= 20),
  necessary boolean not null default true check (necessary),
  external_content boolean not null,
  action text not null check (action in ('accept_all','reject_all','custom','withdraw'))
);

alter table public.inquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.consent_logs enable row level security;

revoke all on public.inquiries from anon, authenticated;
revoke all on public.reviews from anon, authenticated;
revoke all on public.consent_logs from anon, authenticated;
grant insert on public.inquiries to anon;
grant select, insert on public.reviews to anon;
grant insert on public.consent_logs to anon;

create policy "visitors can send an inquiry" on public.inquiries
  for insert to anon with check (status = 'new');
create policy "visitors can read approved reviews" on public.reviews
  for select to anon using (approved = true);
create policy "visitors can submit a review for moderation" on public.reviews
  for insert to anon with check (approved = false and source = 'web' and publish_consent);
create policy "visitors can log their consent choice" on public.consent_logs
  for insert to anon with check (necessary);

create index reviews_approved_created_idx on public.reviews (approved, created_at desc);

create or replace function public.purge_old_data()
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.inquiries where created_at < now() - interval '12 months';
  delete from public.consent_logs where created_at < now() - interval '24 months';
$$;

revoke all on function public.purge_old_data() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('purge-old-data', '17 3 * * *', 'select public.purge_old_data()');
