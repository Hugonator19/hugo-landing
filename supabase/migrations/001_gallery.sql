-- Hugo Centeno — galería mundial
-- Ejecutar una sola vez en Supabase SQL Editor.
-- La tabla gallery_admins no tiene políticas para clientes: solo service_role
-- (o el SQL Editor) puede administrar la lista de propietarios.

create extension if not exists pgcrypto;

create table if not exists public.gallery_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  city text not null,
  country text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  taken_at date,
  storage_path text not null unique,
  alt_text text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gallery_photos_published_idx
  on public.gallery_photos (is_published, taken_at desc);

alter table public.gallery_admins enable row level security;
alter table public.gallery_photos enable row level security;

-- Función protegida: evita exponer la lista de administradores al navegador.
create or replace function public.is_gallery_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.gallery_admins a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_gallery_admin() from public;
grant execute on function public.is_gallery_admin() to anon, authenticated;

drop policy if exists "Public can read published gallery photos" on public.gallery_photos;
create policy "Public can read published gallery photos"
  on public.gallery_photos for select
  to anon, authenticated
  using (is_published = true or public.is_gallery_admin());

drop policy if exists "Only gallery owner can insert photos" on public.gallery_photos;
create policy "Only gallery owner can insert photos"
  on public.gallery_photos for insert
  to authenticated
  with check (public.is_gallery_admin());

drop policy if exists "Only gallery owner can update photos" on public.gallery_photos;
create policy "Only gallery owner can update photos"
  on public.gallery_photos for update
  to authenticated
  using (public.is_gallery_admin())
  with check (public.is_gallery_admin());

drop policy if exists "Only gallery owner can delete photos" on public.gallery_photos;
create policy "Only gallery owner can delete photos"
  on public.gallery_photos for delete
  to authenticated
  using (public.is_gallery_admin());

-- Bucket público para mostrar fotos publicadas a visitantes.
-- Lectura pública implica que quien conozca la URL de un objeto puede verlo;
-- la escritura y eliminación siguen reservadas al administrador autorizado.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery-photos', 'gallery-photos', true, 12582912,
        array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view gallery image objects" on storage.objects;
create policy "Public can view gallery image objects"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'gallery-photos');

drop policy if exists "Gallery owner can upload image objects" on storage.objects;
create policy "Gallery owner can upload image objects"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'gallery-photos' and public.is_gallery_admin());

drop policy if exists "Gallery owner can update image objects" on storage.objects;
create policy "Gallery owner can update image objects"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'gallery-photos' and public.is_gallery_admin())
  with check (bucket_id = 'gallery-photos' and public.is_gallery_admin());

drop policy if exists "Gallery owner can delete image objects" on storage.objects;
create policy "Gallery owner can delete image objects"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'gallery-photos' and public.is_gallery_admin());

grant select on public.gallery_photos to anon, authenticated;
grant insert, update, delete on public.gallery_photos to authenticated;
