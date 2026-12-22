create table public.votomaton_usage_counts (
  day date not null, event text not null, total bigint not null check(total > 0),
  primary key(day,event)
);
alter table public.votomaton_usage_counts enable row level security;
revoke all on public.votomaton_usage_counts from public, anon, authenticated;
grant select,insert,update on public.votomaton_usage_counts to service_role;
create function public.votomaton_count_event(p_event text) returns void language sql set search_path='' as $$
  insert into public.votomaton_usage_counts values ((now() at time zone 'Europe/Paris')::date,p_event,1)
  on conflict(day,event) do update set total=votomaton_usage_counts.total+1
$$;
revoke execute on function public.votomaton_count_event(text) from public,anon,authenticated;
grant execute on function public.votomaton_count_event(text) to service_role;
