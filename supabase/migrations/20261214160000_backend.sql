create table public.newsletter_optins (
  email text primary key check (length(email) <= 180),
  consent_version text not null check (consent_version = 'NEWSLETTER_CONSENT_V1'),
  consented_at timestamptz not null default now(),
  confirmed_at timestamptz,
  source text not null check (source = 'app'),
  confirmation_hash text unique,
  unsubscribe_hash text not null unique,
  unsubscribe_nonce text not null unique
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  reason text not null check (reason in ('photo_sans_accord','personnalite','contenu_blessant','autre')),
  resolved_at timestamptz
);
create table public.tribe_counters (
  tribe_id text primary key,
  count bigint not null check (count >= 0)
);
create table public.api_limits (
  bucket text primary key,
  hits integer not null,
  expires_at timestamptz not null
);
alter table public.newsletter_optins enable row level security;
alter table public.reports enable row level security;
alter table public.tribe_counters enable row level security;
alter table public.api_limits enable row level security;
revoke all on public.newsletter_optins, public.reports, public.tribe_counters, public.api_limits from public, anon, authenticated;
grant select,insert,update,delete on public.newsletter_optins, public.reports, public.tribe_counters, public.api_limits to service_role;
create function public.votomaton_limit(p_bucket text,p_limit integer) returns boolean
language sql set search_path = '' as $$
  insert into public.api_limits(bucket,hits,expires_at) values(p_bucket,1,now()+interval '1 hour')
  on conflict(bucket) do update set
    hits=case when api_limits.expires_at <= now() then 1 else api_limits.hits+1 end,
    expires_at=case when api_limits.expires_at <= now() then excluded.expires_at else api_limits.expires_at end
  where api_limits.expires_at <= now() or api_limits.hits < p_limit
  returning hits <= p_limit
$$;
create function public.votomaton_join(p_tribe text) returns bigint
language sql set search_path = '' as $$
  insert into public.tribe_counters values(p_tribe,1)
  on conflict(tribe_id) do update set count=tribe_counters.count+1 returning count
$$;
revoke execute on function public.votomaton_limit(text,integer), public.votomaton_join(text) from public, anon, authenticated;
grant execute on function public.votomaton_limit(text,integer), public.votomaton_join(text) to service_role;
create function public.votomaton_begin_optin(p_email text,p_version text,p_confirm text,p_unsubscribe text,p_nonce text)
returns boolean language sql set search_path = '' as $$
  insert into public.newsletter_optins(email,consent_version,source,confirmation_hash,unsubscribe_hash,unsubscribe_nonce)
  values(p_email,p_version,'app',p_confirm,p_unsubscribe,p_nonce)
  on conflict(email) do update set consented_at=now(),
    consent_version=excluded.consent_version, confirmation_hash=excluded.confirmation_hash,
    unsubscribe_hash=excluded.unsubscribe_hash, unsubscribe_nonce=excluded.unsubscribe_nonce
  where newsletter_optins.confirmed_at is null and newsletter_optins.consented_at < now()-interval '24 hours'
  returning true
$$;
revoke execute on function public.votomaton_begin_optin(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.votomaton_begin_optin(text,text,text,text,text) to service_role;
