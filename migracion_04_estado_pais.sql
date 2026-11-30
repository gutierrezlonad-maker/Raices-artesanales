-- =====================================================================
-- Raíces Artesanales - Migración 04: estado y país de los clientes
-- Ejecútalo ANTES de subir los archivos nuevos a GitHub.
-- Supabase > SQL Editor > New query > pegar todo > Run
-- Se puede ejecutar más de una vez sin duplicar nada.
-- Supabase puede avisar de "destructive operations" por el DROP: es normal.
-- =====================================================================

-- 1. Columnas nuevas (los clientes que ya existen quedan vacíos y las
--    llenan en su próxima compra o al crear una cuenta nueva)
alter table public.usuarios add column if not exists estado text;
alter table public.usuarios add column if not exists pais   text;

alter table public.usuarios drop constraint if exists usuarios_estado_pais_largo;
alter table public.usuarios add constraint usuarios_estado_pais_largo
  check (char_length(estado) <= 80 and char_length(pais) <= 80);

-- 2. El registro guarda también estado y país
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.usuarios (id, correo, nombre, telefono, direccion, ciudad, estado, pais, codigo_postal)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nombre', ''),
    nullif(new.raw_user_meta_data->>'telefono', ''),
    nullif(new.raw_user_meta_data->>'direccion', ''),
    nullif(new.raw_user_meta_data->>'ciudad', ''),
    nullif(left(new.raw_user_meta_data->>'estado', 80), ''),
    nullif(left(new.raw_user_meta_data->>'pais', 80), ''),
    nullif(new.raw_user_meta_data->>'codigo_postal', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
