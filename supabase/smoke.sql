begin;
set local role service_role;
do $$
begin
  if public.votomaton_limit('smoke:limit', 1) is distinct from true then
    raise exception 'First request was denied';
  end if;
  if public.votomaton_limit('smoke:limit', 1) is true then
    raise exception 'Rate limit did not apply';
  end if;
  if public.votomaton_join('smoke:tribe') <> 1 or public.votomaton_join('smoke:tribe') <> 2 then
    raise exception 'Wrong aggregate';
  end if;
  if public.votomaton_begin_optin('smoke@example.invalid','NEWSLETTER_CONSENT_V1','confirm-1','unsub-1','nonce-1') is distinct from true then
    raise exception 'Opt-in not created';
  end if;
  if public.votomaton_begin_optin('smoke@example.invalid','NEWSLETTER_CONSENT_V1','confirm-2','unsub-2','nonce-2') is true then
    raise exception 'Active token was replaced';
  end if;
  if has_table_privilege('anon','public.newsletter_optins','SELECT') or
     has_table_privilege('authenticated','public.reports','INSERT') or
     has_function_privilege('anon','public.votomaton_join(text)','EXECUTE') then
    raise exception 'Direct access must be denied';
  end if;
end $$;
rollback;
