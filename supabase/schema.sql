-- =====================================================================
-- MyArt Museum — Supabase setup
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run once on a fresh project.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.museums (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  owner_name  text not null default '' check (char_length(owner_name) <= 60),
  name        text not null check (char_length(name) between 1 and 40),
  slug        text not null unique
                check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  -- Colors for every part of the building and gallery, e.g. {"roof":"#a0643a","wall":"#efe6d6",...}
  -- Missing keys fall back to the default style in the app.
  colors      jsonb not null default '{}'::jsonb
                check (jsonb_typeof(colors) = 'object' and pg_column_size(colors) < 4096),
  visibility  text not null default 'public'   check (visibility in ('public', 'unlisted', 'private')),
  created_at  timestamptz not null default now()
);

create table if not exists public.artworks (
  id          uuid primary key default gen_random_uuid(),
  museum_id   uuid not null references public.museums(id) on delete cascade,
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null default 'Untitled' check (char_length(title) between 1 and 80),
  year        text check (char_length(year) <= 10),
  medium      text check (char_length(medium) <= 60),
  note        text check (char_length(note) <= 300),
  image_path  text not null,               -- path inside the "artworks" storage bucket
  width       int,
  height      int,
  position    double precision not null default 0,   -- order along the wall
  created_at  timestamptz not null default now()
);

-- Optional avatar drawn beside the building. Only files in /public/avatars are allowed.
alter table public.museums add column if not exists avatar_url text
  check (avatar_url is null or avatar_url ~ '^/avatars/[a-z0-9-]+\.png$');

-- Visit counter. record_view() skips the owner and private museums.
alter table public.museums add column if not exists views integer not null default 0;
create or replace function public.record_view(p_museum uuid)
returns void language sql security definer set search_path = public as $$
  update public.museums set views = views + 1
   where id = p_museum and visibility <> 'private' and owner_id is distinct from auth.uid();
$$;
revoke all on function public.record_view(uuid) from public;
grant execute on function public.record_view(uuid) to anon, authenticated;

-- Frame style for one piece (null = use the museum's default frame).
-- Added after the first release; "if not exists" makes this safe to re-run.
alter table public.artworks add column if not exists frame text
  check (frame in ('classic','thin','thick','double','bamboo','round','none'));

create index if not exists museums_owner_idx      on public.museums (owner_id);
create index if not exists museums_visibility_idx on public.museums (visibility, created_at desc);
create index if not exists artworks_museum_idx    on public.artworks (museum_id, position);

-- ---------- Row Level Security ---------------------------------------
-- The database itself enforces who can see and change what, so a bug in
-- the frontend can never let someone edit another person's museum.

alter table public.museums  enable row level security;
alter table public.artworks enable row level security;

-- Museums: anyone can read public/unlisted ones; owners can read their private ones.
create policy "museums_select" on public.museums
  for select using (visibility <> 'private' or owner_id = (select auth.uid()));

create policy "museums_insert" on public.museums
  for insert to authenticated with check (owner_id = (select auth.uid()));

create policy "museums_update" on public.museums
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "museums_delete" on public.museums
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Artworks: readable when their museum is readable; writable only by the museum owner.
create policy "artworks_select" on public.artworks
  for select using (
    exists (
      select 1 from public.museums m
      where m.id = museum_id
        and (m.visibility <> 'private' or m.owner_id = (select auth.uid()))
    )
  );

create policy "artworks_insert" on public.artworks
  for insert to authenticated with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.museums m where m.id = museum_id and m.owner_id = (select auth.uid()))
  );

create policy "artworks_update" on public.artworks
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "artworks_delete" on public.artworks
  for delete to authenticated using (owner_id = (select auth.uid()));

-- ---------- Image storage --------------------------------------------
-- Public bucket: images load by URL with no sign-in, which visitors need.
-- Each user can only upload/replace/delete files inside a folder named
-- after their own user id:  artworks/<user-id>/<file>.webp
-- 5 MB limit per file; the app compresses images to WebP before upload.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artworks', 'artworks', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "artworks_storage_insert" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'artworks' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "artworks_storage_update" on storage.objects
  for update to authenticated using (
    bucket_id = 'artworks' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "artworks_storage_delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'artworks' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
