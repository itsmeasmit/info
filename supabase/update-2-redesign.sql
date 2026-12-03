-- =====================================================================
-- Update for the redesigned site: project page images, testimonials, stats.
-- Run once in Supabase > SQL Editor. Safe to run again.
-- =====================================================================

alter table public.projects add column if not exists images text[] not null default '{}';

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

do $$
declare t text;
begin
  foreach t in array array['testimonials','stats'] loop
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
