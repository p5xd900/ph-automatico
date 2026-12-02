-- Migração adicional, não altera contas, mídias ou chaves existentes.
create table if not exists public.ph_ai_usage (
  user_id uuid references public.ph_members(user_id) on delete cascade,
  day date not null,
  requests integer not null default 0 check (requests between 0 and 30),
  primary key (user_id, day)
);
alter table public.ph_ai_usage enable row level security;
revoke all on public.ph_ai_usage from public, anon, authenticated;
grant select,insert,update,delete on public.ph_ai_usage to service_role;
create or replace function public.ph_take_ai_quota(p_user uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  insert into public.ph_ai_usage(user_id,day,requests)
  values (p_user,(now() at time zone 'UTC')::date,1)
  on conflict (user_id,day) do update set requests=ph_ai_usage.requests+1
  where ph_ai_usage.requests < 30 returning requests into n;
  return n is not null;
end;
$$;
revoke all on function public.ph_take_ai_quota(uuid) from public, anon, authenticated;
grant execute on function public.ph_take_ai_quota(uuid) to service_role;
