-- Execute uma vez no SQL Editor do projeto existente. Pode repetir sem apagar dados.
create table if not exists public.ph_auto_rules (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.ph_members(user_id) on delete cascade,
 name text not null, account_id text not null, platform text not null, folder text not null, times jsonb not null,
 caption text not null default '', active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.ph_auto_jobs (
 id uuid primary key default gen_random_uuid(), rule_id uuid not null references public.ph_auto_rules(id), user_id uuid not null references public.ph_members(user_id) on delete cascade,
 account_id text not null, media_id text not null, scheduled_for timestamptz not null,
 status text not null default 'sending', detail text, created_at timestamptz not null default now(),
 unique(user_id,account_id,media_id), unique(user_id,account_id,scheduled_for)
);
create table if not exists public.ph_drive_tokens (user_id uuid primary key references public.ph_members(user_id) on delete cascade, cipher text not null);
create table if not exists public.ph_drive_states (nonce text primary key, user_id uuid not null references public.ph_members(user_id) on delete cascade, expires_at timestamptz not null);
create table if not exists public.ph_ai_usage (user_id uuid references public.ph_members(user_id) on delete cascade, day date not null, requests integer not null default 0, primary key(user_id,day));
alter table public.ph_ai_usage drop constraint if exists ph_ai_usage_requests_check;
alter table public.ph_ai_usage add constraint ph_ai_usage_requests_check check(requests>=0);
create or replace function public.ph_take_ai_quota(p_user uuid) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 insert into public.ph_ai_usage(user_id,day,requests) values(p_user,(now() at time zone 'UTC')::date,1) on conflict(user_id,day) do update set requests=ph_ai_usage.requests+1;
 return true;
end;$$;
-- Reserva atômica, não repete uma mídia na mesma conta nem o mesmo horário. Falhas incertas exigem revisão.
create or replace function public.ph_claim_job(p_rule uuid,p_media text,p_at timestamptz) returns uuid language plpgsql security invoker set search_path='' as $$
declare r public.ph_auto_rules%rowtype; j uuid;
begin
 select a.* into r from public.ph_auto_rules a join public.ph_members m on m.user_id=a.user_id where a.id=p_rule and a.active and m.active and not m.must_change for update of a;
 if not found then return null; end if;
 insert into public.ph_auto_jobs(rule_id,user_id,account_id,media_id,scheduled_for) values(r.id,r.user_id,r.account_id,p_media,p_at) on conflict do nothing returning id into j;
 return j;
end;$$;
DO $$ declare t text; begin foreach t in array array['ph_auto_rules','ph_auto_jobs','ph_drive_tokens','ph_drive_states','ph_ai_usage'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
end loop; end $$;
revoke all on function public.ph_claim_job(uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.ph_claim_job(uuid,text,timestamptz) to service_role;
revoke all on function public.ph_take_ai_quota(uuid) from public,anon,authenticated;
grant execute on function public.ph_take_ai_quota(uuid) to service_role;
create table if not exists public.ph_telegram (user_id uuid primary key references public.ph_members(user_id) on delete cascade, cipher text not null);
alter table public.ph_telegram enable row level security;
revoke all on public.ph_telegram from public,anon,authenticated;
grant select,insert,update,delete on public.ph_telegram to service_role;
