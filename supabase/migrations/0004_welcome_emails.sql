-- Who has had the thank-you email, so nobody gets it twice. Only the welcome-email function touches it.
create table public.welcome_emails (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now()
);
alter table public.welcome_emails enable row level security;
revoke all on public.welcome_emails from anon, authenticated;
grant select, insert, delete on public.welcome_emails to service_role;
comment on table public.welcome_emails is 'Written only by the welcome-email function. No policies on purpose.';
