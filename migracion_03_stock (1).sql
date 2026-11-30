-- =====================================================================
-- Raíces Artesanales - Migración 03: inventario (stock)
-- Ejecútalo DESPUÉS de las migraciones 01 y 02.
-- Supabase > SQL Editor > New query > pegar todo > Run
-- Se puede ejecutar más de una vez sin duplicar nada ni reiniciar el stock.
-- Supabase puede avisar de "destructive operations" por los DROP: es normal.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. COLUMNA stock
--    Los productos que ya existen empiezan con 10 piezas (luego las
--    cambias desde el panel). Los productos nuevos empiezan en 0 y tú
--    escribes cuántas hay al crearlos.
-- ---------------------------------------------------------------------
alter table public.productos add column if not exists stock integer not null default 10;
alter table public.productos alter column stock set default 0;

alter table public.productos drop constraint if exists productos_stock_no_negativo;
alter table public.productos add constraint productos_stock_no_negativo check (stock >= 0);

-- ---------------------------------------------------------------------
-- 2. crear_pedido: ahora revisa y descuenta el stock
--    Todo ocurre en una sola transacción: si algo falla, no se crea el
--    pedido y el stock queda igual. Los productos del pedido se bloquean
--    mientras se revisan, así dos clientes no pueden comprar la misma
--    última pieza.
-- ---------------------------------------------------------------------
create or replace function public.crear_pedido(
  p_items            jsonb,   -- [{"clave":"001","cantidad":2}, {"clave":"005","cantidad":1}]
  p_direccion_envio  text,
  p_metodo_pago      text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario       uuid := auth.uid();
  v_pedido_id     bigint;
  v_numero        text;
  v_recibidos     int;
  v_validos       int;
  v_subtotal      numeric(10,2);
  v_unidades      int;
  v_total         numeric(10,2);
  v_falta_nombre  text;
  v_falta_stock   int;
  v_claves        int;
  v_descontados   int;
begin
  if v_usuario is null then
    raise exception 'Inicia sesión para confirmar tu pedido.';
  end if;

  if p_metodo_pago is null or p_metodo_pago not in ('tarjeta', 'oxxo', 'transferencia') then
    raise exception 'Método de pago no válido.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido no tiene productos.';
  end if;

  if not exists (select 1 from public.usuarios where id = v_usuario) then
    raise exception 'No encontramos tu cuenta de cliente.';
  end if;

  -- Todos los productos deben existir, estar activos y tener cantidad válida
  select count(*) into v_recibidos
  from jsonb_to_recordset(p_items) as i(clave text, cantidad int);

  select count(*), sum(pr.precio * i.cantidad), sum(i.cantidad)
    into v_validos, v_subtotal, v_unidades
  from jsonb_to_recordset(p_items) as i(clave text, cantidad int)
  join public.productos pr on pr.clave = i.clave and pr.activo
  where i.cantidad between 1 and 50;

  if v_validos is distinct from v_recibidos then
    raise exception 'Alguno de los productos del pedido ya no está disponible.';
  end if;

  -- Bloquear los productos (siempre en el mismo orden) y revisar existencias
  perform 1
  from public.productos
  where clave in (select i.clave from jsonb_to_recordset(p_items) as i(clave text))
  order by clave
  for update;

  select pr.nombre, pr.stock
    into v_falta_nombre, v_falta_stock
  from (
    select i.clave, sum(i.cantidad)::int as pedidas
    from jsonb_to_recordset(p_items) as i(clave text, cantidad int)
    group by i.clave
  ) t
  join public.productos pr on pr.clave = t.clave
  where pr.stock < t.pedidas
  order by pr.clave
  limit 1;

  if found then
    if v_falta_stock <= 0 then
      raise exception 'Lo sentimos, "%" está agotado. Quítalo del carrito para continuar.', v_falta_nombre;
    else
      raise exception 'Solo quedan % pieza(s) de "%". Ajusta la cantidad en tu carrito.', v_falta_stock, v_falta_nombre;
    end if;
  end if;

  -- Descontar del inventario
  select count(distinct i.clave) into v_claves
  from jsonb_to_recordset(p_items) as i(clave text, cantidad int);

  update public.productos pr
     set stock = pr.stock - t.pedidas
    from (
      select i.clave, sum(i.cantidad)::int as pedidas
      from jsonb_to_recordset(p_items) as i(clave text, cantidad int)
      group by i.clave
    ) t
   where pr.clave = t.clave
     and pr.stock >= t.pedidas;
  get diagnostics v_descontados = row_count;

  if v_descontados is distinct from v_claves then
    raise exception 'El inventario cambió mientras comprabas. Inténtalo de nuevo.';
  end if;

  v_total := case when v_unidades >= 3 then round(v_subtotal * 0.9) else v_subtotal end;

  insert into public.pedidos (usuario_id, total, direccion_envio, metodo_pago, historial)
  values (
    v_usuario, v_total, p_direccion_envio, p_metodo_pago,
    jsonb_build_array(jsonb_build_object('estado', 0, 'fecha', now()))
  )
  returning id, numero into v_pedido_id, v_numero;

  insert into public.detalle_pedido (pedido_id, producto_clave, cantidad, precio_unitario)
  select v_pedido_id, pr.clave, i.cantidad, pr.precio
  from jsonb_to_recordset(p_items) as i(clave text, cantidad int)
  join public.productos pr on pr.clave = i.clave;

  return v_numero;
end;
$$;

revoke execute on function public.crear_pedido(jsonb, text, text) from public, anon;
grant  execute on function public.crear_pedido(jsonb, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3. ajustar_stock: el administrador suma (o resta) piezas
--    Se hace en la base de datos para que no se pise con una compra que
--    ocurra al mismo tiempo. Devuelve el stock nuevo. No deja bajar de 0.
-- ---------------------------------------------------------------------
create or replace function public.ajustar_stock(p_clave text, p_cambio integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nuevo integer;
begin
  if not public.es_admin() then
    raise exception 'No tienes permiso para cambiar el inventario.';
  end if;

  if p_cambio is null or p_cambio = 0 or abs(p_cambio) > 100000 then
    raise exception 'Escribe una cantidad válida.';
  end if;

  update public.productos
     set stock = stock + p_cambio
   where clave = p_clave
     and stock + p_cambio >= 0
  returning stock into v_nuevo;

  if not found then
    if exists (select 1 from public.productos where clave = p_clave) then
      raise exception 'No se puede dejar el inventario por debajo de 0.';
    end if;
    raise exception 'El producto no existe.';
  end if;

  return v_nuevo;
end;
$$;

revoke execute on function public.ajustar_stock(text, integer) from public, anon;
grant  execute on function public.ajustar_stock(text, integer) to authenticated;
