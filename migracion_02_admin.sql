-- =====================================================================
-- Raíces Artesanales - Migración 02: panel de administración
-- Ejecútalo DESPUÉS de schema_raices_artesanales.sql y migracion_01_conexion.sql
-- Supabase > SQL Editor > New query > pegar todo > Run
-- Se puede ejecutar más de una vez sin duplicar nada.
-- Supabase puede avisar de "destructive operations" por los DROP: es normal.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Imagen para países y artesanos (los productos ya tenían)
-- ---------------------------------------------------------------------
alter table public.paises    add column if not exists imagen text;
alter table public.artesanos add column if not exists imagen text;

-- ---------------------------------------------------------------------
-- 2. ADMINISTRADORES
--    Solo las cuentas que estén en esta tabla pueden usar el panel.
--    La tabla no tiene políticas: desde la página nadie puede leerla ni
--    modificarla. Se llena a mano desde el SQL Editor (ver el final).
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  creado_en  timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.es_admin() from public;
grant execute on function public.es_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. PERMISOS BÁSICOS (por si tu proyecto no los da automáticamente)
--    Las reglas de seguridad (RLS) de abajo son las que deciden quién
--    puede ver o cambiar cada fila.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.paises, public.artesanos, public.productos to anon, authenticated;
grant insert, update, delete on public.paises, public.artesanos, public.productos to authenticated;

grant select, update         on public.usuarios          to authenticated;
grant select, update         on public.pedidos           to authenticated;
grant select                 on public.detalle_pedido    to authenticated;
grant insert                 on public.mensajes_contacto to anon, authenticated;
grant select, update, delete on public.mensajes_contacto to authenticated;

grant usage on sequence public.mensajes_contacto_id_seq to anon, authenticated;
grant usage on sequence public.paises_id_seq            to authenticated;
grant usage on sequence public.artesanos_id_seq         to authenticated;

-- ---------------------------------------------------------------------
-- 4. REGLAS PARA EL ADMINISTRADOR
--    (se suman a las del cliente: el cliente sigue viendo solo lo suyo)
-- ---------------------------------------------------------------------

-- Catálogo: el admin ve todo (incluso productos desactivados) y lo edita
drop policy if exists "paises_admin_ver" on public.paises;
create policy "paises_admin_ver" on public.paises for select to authenticated using (public.es_admin());
drop policy if exists "paises_admin_crear" on public.paises;
create policy "paises_admin_crear" on public.paises for insert to authenticated with check (public.es_admin());
drop policy if exists "paises_admin_editar" on public.paises;
create policy "paises_admin_editar" on public.paises for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "paises_admin_borrar" on public.paises;
create policy "paises_admin_borrar" on public.paises for delete to authenticated using (public.es_admin());

drop policy if exists "artesanos_admin_ver" on public.artesanos;
create policy "artesanos_admin_ver" on public.artesanos for select to authenticated using (public.es_admin());
drop policy if exists "artesanos_admin_crear" on public.artesanos;
create policy "artesanos_admin_crear" on public.artesanos for insert to authenticated with check (public.es_admin());
drop policy if exists "artesanos_admin_editar" on public.artesanos;
create policy "artesanos_admin_editar" on public.artesanos for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "artesanos_admin_borrar" on public.artesanos;
create policy "artesanos_admin_borrar" on public.artesanos for delete to authenticated using (public.es_admin());

drop policy if exists "productos_admin_ver" on public.productos;
create policy "productos_admin_ver" on public.productos for select to authenticated using (public.es_admin());
drop policy if exists "productos_admin_crear" on public.productos;
create policy "productos_admin_crear" on public.productos for insert to authenticated with check (public.es_admin());
drop policy if exists "productos_admin_editar" on public.productos;
create policy "productos_admin_editar" on public.productos for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "productos_admin_borrar" on public.productos;
create policy "productos_admin_borrar" on public.productos for delete to authenticated using (public.es_admin());

-- Clientes, pedidos y mensajes
drop policy if exists "usuarios_admin_ver" on public.usuarios;
create policy "usuarios_admin_ver" on public.usuarios for select to authenticated using (public.es_admin());

drop policy if exists "pedidos_admin_ver" on public.pedidos;
create policy "pedidos_admin_ver" on public.pedidos for select to authenticated using (public.es_admin());
drop policy if exists "pedidos_admin_editar" on public.pedidos;
create policy "pedidos_admin_editar" on public.pedidos for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "detalle_admin_ver" on public.detalle_pedido;
create policy "detalle_admin_ver" on public.detalle_pedido for select to authenticated using (public.es_admin());

drop policy if exists "contacto_admin_ver" on public.mensajes_contacto;
create policy "contacto_admin_ver" on public.mensajes_contacto for select to authenticated using (public.es_admin());
drop policy if exists "contacto_admin_editar" on public.mensajes_contacto;
create policy "contacto_admin_editar" on public.mensajes_contacto for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "contacto_admin_borrar" on public.mensajes_contacto;
create policy "contacto_admin_borrar" on public.mensajes_contacto for delete to authenticated using (public.es_admin());

-- ---------------------------------------------------------------------
-- 5. ALMACÉN DE IMÁGENES (Supabase Storage)
--    Cualquiera puede VER las imágenes (la tienda las muestra); solo el
--    administrador puede subir, cambiar o borrar.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "imagenes_ver" on storage.objects;
create policy "imagenes_ver" on storage.objects
  for select using (bucket_id = 'imagenes');

drop policy if exists "imagenes_admin_subir" on storage.objects;
create policy "imagenes_admin_subir" on storage.objects
  for insert to authenticated with check (bucket_id = 'imagenes' and public.es_admin());

drop policy if exists "imagenes_admin_cambiar" on storage.objects;
create policy "imagenes_admin_cambiar" on storage.objects
  for update to authenticated
  using (bucket_id = 'imagenes' and public.es_admin())
  with check (bucket_id = 'imagenes' and public.es_admin());

drop policy if exists "imagenes_admin_borrar" on storage.objects;
create policy "imagenes_admin_borrar" on storage.objects
  for delete to authenticated using (bucket_id = 'imagenes' and public.es_admin());

-- =====================================================================
-- ÚLTIMO PASO (hazlo por separado, en una consulta nueva):
-- convierte TU cuenta en administradora. Cambia el correo por el tuyo.
-- La cuenta debe existir ya (créala en tu tienda, en "Mi cuenta").
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'tu-correo@gmail.com'
--   on conflict do nothing;
--
-- Debe decir "Success. 1 row affected" (si dice 0 filas, el correo no existe).
-- =====================================================================
