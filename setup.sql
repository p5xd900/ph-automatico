-- Execute no SQL Editor do seu projeto Supabase. Não contém credenciais.
create table if not exists public.ph_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique, role text not null default 'member' check(role in ('admin','member')),
  active boolean not null default true, must_change boolean not null default true
);
create table if not exists public.ph_workspaces (
  user_id uuid primary key references public.ph_members(user_id) on delete cascade,
  state jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);
create table if not exists public.ph_integrations (
  user_id uuid primary key references public.ph_members(user_id) on delete cascade,
  zernio_cipher text not null
);
alter table public.ph_members enable row level security;
alter table public.ph_workspaces enable row level security;
alter table public.ph_integrations enable row level security;
revoke all on public.ph_members,public.ph_workspaces,public.ph_integrations from anon,authenticated;
grant select,insert,update,delete on public.ph_members,public.ph_workspaces,public.ph_integrations to service_role;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('ph-media','ph-media',false,52428800,array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/quicktime','video/webm'])
on conflict(id) do update set public=false,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
-- Não crie políticas públicas no bucket ph-media. O servidor assina cada acesso individual.
-- Depois de criar seu próprio usuário no Authentication > Users, substitua o e-mail abaixo
-- e execute SOMENTE o comando comentado (remova os dois hífens):
-- insert into public.ph_members(user_id,email,role,active,must_change) select id,email,'admin',true,false from auth.users where lower(email)=lower('SEU_EMAIL_AQUI') on conflict(user_id) do update set role='admin',active=true,must_change=false;
