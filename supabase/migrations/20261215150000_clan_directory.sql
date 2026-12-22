create table public.clan_directory (
  owner_hash text primary key,
  tribe_id text not null,
  nickname_key text not null unique,
  joined_at timestamptz not null default now()
);
alter table public.clan_directory enable row level security;
revoke all on public.clan_directory from anon, authenticated;
create index clan_directory_page on public.clan_directory (tribe_id, joined_at, nickname_key);

create function public.clan_page(p_owner text, p_tribe text, p_offset integer)
returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'count', (select count(*) from clan_directory where tribe_id=p_tribe),
    'members', (select coalesce(jsonb_agg(page.nickname_key order by page.joined_at, page.nickname_key),'[]'::jsonb)
      from (select nickname_key, joined_at from clan_directory where tribe_id=p_tribe
        and owner_hash<>p_owner order by joined_at, nickname_key limit 20 offset p_offset) page)
  ) where exists (select 1 from clan_directory where owner_hash=p_owner and tribe_id=p_tribe);
$$;
revoke execute on function public.clan_page(text,text,integer) from public, anon, authenticated;
grant execute on function public.clan_page(text,text,integer) to service_role;
