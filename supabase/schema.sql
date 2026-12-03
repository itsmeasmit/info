-- =====================================================================
-- Portfolio database for Supabase
-- Run this once: Supabase dashboard > SQL Editor > New query > paste > Run.
-- Before running, change the email on the last line to the one you'll
-- sign in with. It's safe to run again; it won't delete your content.
-- =====================================================================

-- ---------- who is allowed to edit ----------
create table if not exists public.admins (
  email text primary key
);

-- True when the signed-in user's email is in public.admins.
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- profile and site text (one row) ----------
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- content lists ----------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  title text not null,
  summary text, description text, cover_url text, role text,
  tags text[] not null default '{}',
  year text, link_url text, link_label text,
  featured boolean not null default false,
  images text[] not null default '{}'
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  title text not null,
  image_url text not null,
  category text, client text, year text
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  title text not null,
  description text, icon text, link_url text, link_label text
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  name text not null,
  category text
);

create table if not exists public.experience (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  role text not null,
  company text, start text, "end" text, location text, description text, link_url text
);

create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  degree text not null,
  school text, location text, start text, "end" text, description text
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  title text not null,
  role text, date_text text, organizer text, description text, image_url text, link_url text
);

create table if not exists public.socials (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  platform text not null,
  url text not null,
  label text
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  quote text not null,
  name text not null,
  role text, company text, photo_url text, link_url text
);

create table if not exists public.stats (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  value text not null,
  suffix text,
  label text not null
);

-- ---------- contact form messages ----------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 200),
  subject text check (char_length(subject) <= 300),
  message text not null check (char_length(message) between 1 and 5000),
  is_read boolean not null default false
);

-- ---------- access rules (row level security) ----------
-- Visitors can read published content and send messages.
-- Only admins can see hidden content, edit anything, or read messages.

alter table public.admins enable row level security;
alter table public.site_settings enable row level security;
alter table public.messages enable row level security;

drop policy if exists "admins read own list" on public.admins;
create policy "admins read own list" on public.admins for select using (public.is_admin());

drop policy if exists "anyone reads settings" on public.site_settings;
create policy "anyone reads settings" on public.site_settings for select using (true);
drop policy if exists "admins write settings" on public.site_settings;
create policy "admins write settings" on public.site_settings for all
  using (public.is_admin()) with check (public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['projects','gallery','services','skills','experience','education','events','testimonials','stats','socials'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "read published" on public.%I', t);
    execute format('create policy "read published" on public.%I for select using (published or public.is_admin())', t);
    execute format('drop policy if exists "admins insert" on public.%I', t);
    execute format('create policy "admins insert" on public.%I for insert with check (public.is_admin())', t);
    execute format('drop policy if exists "admins update" on public.%I', t);
    execute format('create policy "admins update" on public.%I for update using (public.is_admin()) with check (public.is_admin())', t);
    execute format('drop policy if exists "admins delete" on public.%I', t);
    execute format('create policy "admins delete" on public.%I for delete using (public.is_admin())', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create index if not exists %I on public.%I (sort_order)', t || '_sort_idx', t);
  end loop;
end $$;

drop policy if exists "anyone sends messages" on public.messages;
create policy "anyone sends messages" on public.messages for insert with check (is_read = false);
drop policy if exists "admins read messages" on public.messages;
create policy "admins read messages" on public.messages for select using (public.is_admin());
drop policy if exists "admins update messages" on public.messages;
create policy "admins update messages" on public.messages for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete messages" on public.messages;
create policy "admins delete messages" on public.messages for delete using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
grant insert on public.messages to anon, authenticated;
grant select, update, delete on public.messages to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- image and file storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760,
        array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','application/pdf'])
on conflict (id) do update set public = true;

drop policy if exists "media is public" on storage.objects;
create policy "media is public" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins update media" on storage.objects;
create policy "admins update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- ---------- empty settings row ----------
insert into public.site_settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- ---------- your admin email: CHANGE THIS ----------
insert into public.admins (email) values ('mail@angelacharya.com.np') on conflict do nothing;
