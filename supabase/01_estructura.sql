-- =============================================================
-- HOMEVERDE — Base de datos (Supabase / PostgreSQL)
-- Archivo 1 de 4: ESTRUCTURA Y REGLAS AUTOMÁTICAS
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pegar TODO
-- este archivo → Run. Después correr 02_seguridad.sql y
-- 03_datos_prueba.sql en ese orden.
--
-- Índice
--   1. Valores permitidos (departamentos, roles, estados)
--   2. Tablas del Catálogo: categorías, marcas, productos, fotos
--   3. Tablas de Ventas: clientes, pedidos, detalle, favoritos
--   4. Tablas del Equipo: personal, configuración, historial
--   5. Funciones de ayuda: quién es el usuario y qué rol tiene
--   6. Reglas automáticas del Catálogo (límites y permisos por campo)
--   7. Reglas automáticas de Pedidos (código, stock, reabiertos)
--   8. Reglas automáticas del Personal (nunca cero administradores)
--   9. Historial de movimientos automático (bitácora inmutable)
--  10. Funciones que usa la tienda (crear pedido, mis pedidos, más vendidos)
-- =============================================================


-- ---------- 1. Valores permitidos ----------
-- Los 9 departamentos de Bolivia: ningún pedido o cliente puede tener otro valor.
create domain public.departamento_bo as text
  check (value in ('La Paz','Santa Cruz','Cochabamba','Oruro','Potosí',
                   'Chuquisaca','Tarija','Beni','Pando'));

-- Cargos del personal: Administrador Principal, Gestor de Inventario, Gestor de Pedidos.
create domain public.rol_personal as text
  check (value in ('superadmin','inventario','pedidos'));

-- Los 5 estados oficiales del pedido.
create domain public.estado_pedido as text
  check (value in ('pendiente','confirmado','enviado','entregado','cancelado'));

-- Pone la fecha de "última modificación" cada vez que una fila cambia.
create function public.tocar_actualizado_en()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  return new;
end $$;


-- ---------- 2. Catálogo ----------

-- 2.1 Categorías: Televisores, Línea Blanca, Electrodomésticos, Tecnología, Sonido y Audio…
create table public.categorias (
  id                 bigint generated always as identity primary key,
  nombre             text not null unique check (length(trim(nombre)) between 2 and 60),
  slug               text not null unique check (slug ~ '^[a-z0-9_]+$'),   -- identificador sin tildes ni espacios
  -- Sección "Explora nuestras categorías"
  icono              text,                                  -- ruta o URL de la imagen del ícono
  mostrar_en_explora boolean not null default false,        -- Sí: fila principal · No: solo en "Ver más"
  -- Sección de la categoría en la portada (solo Administrador Principal)
  mostrar_en_portada boolean not null default false,
  plantilla          char(1) check (plantilla in ('A','B','C')),
  orden_portada      integer not null default 0,
  titulo             text,
  subtitulo          text,
  encabezado_negrita text,                                  -- parte en negrita del encabezado (Plantillas B y C)
  encabezado         text,
  kicker             text,                                  -- texto pequeño sobre el producto (Plantilla C)
  sello              text,                                  -- sello de la tarjeta (Plantilla A)
  texto_boton        text not null default 'Ver más',
  imagen_pc          text,
  imagen_movil       text,
  seleccion_c        text not null default 'automatico' check (seleccion_c in ('automatico','manual')),
  palabras_filtro    text[] not null default '{}',          -- botones de filtro: {"32\"","QLED",…}
  es_prueba          boolean not null default false,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),
  -- Una categoría en portada necesita su plantilla
  constraint portada_con_plantilla check (not mostrar_en_portada or plantilla is not null)
);
create trigger categorias_actualizado before update on public.categorias
  for each row execute function public.tocar_actualizado_en();

-- 2.2 Marcas (no se pueden eliminar, solo editar)
create table public.marcas (
  id             bigint generated always as identity primary key,
  nombre         text not null unique check (length(trim(nombre)) between 1 and 60),
  slug           text not null unique check (slug ~ '^[a-z0-9_]+$'),
  logo           text,                                      -- vacío = la tienda muestra el logo de Home Verde
  en_portada     boolean not null default false,            -- máximo 8 (regla en la sección 6)
  orden_portada  integer not null default 0,
  es_prueba      boolean not null default false,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create trigger marcas_actualizado before update on public.marcas
  for each row execute function public.tocar_actualizado_en();

-- 2.3 Productos (sin código ni SKU: el "id" automático sirve para el Excel)
create table public.productos (
  id                  bigint generated always as identity primary key,
  nombre              text not null check (length(trim(nombre)) between 2 and 160),
  descripcion         text not null default '',             -- aquí van tamaño, tecnología, capacidad…
  categoria_id        bigint references public.categorias(id) on delete set null,  -- vacía = "Sin categoría"
  marca_id            bigint not null references public.marcas(id) on delete restrict,
  precio              numeric(12,2) not null check (precio >= 0),          -- precio actual (Bs)
  precio_descuento    numeric(12,2) check (precio_descuento >= 0),         -- solo Administrador Principal
  mostrar_descuento   boolean not null default false,                      -- solo Administrador Principal
  en_oferta_dia       boolean not null default false,                      -- contador de ofertas, máximo 4
  elegido_plantilla_c boolean not null default false,                      -- Plantilla C manual, máximo 4 por categoría
  stock               integer not null default 0 check (stock >= 0),
  garantia            text,
  es_prueba           boolean not null default false,
  creado_en           timestamptz not null default now(),
  actualizado_en      timestamptz not null default now(),
  -- Si se muestra el descuento, debe existir y ser menor que el precio actual
  constraint descuento_valido check (
    not mostrar_descuento or (precio_descuento is not null and precio_descuento < precio))
);
create index productos_categoria_idx on public.productos (categoria_id);
create index productos_marca_idx on public.productos (marca_id);
create trigger productos_actualizado before update on public.productos
  for each row execute function public.tocar_actualizado_en();

-- Precio que paga el cliente: el de descuento si está activo, si no el actual.
create function public.precio_final(p public.productos)
returns numeric language sql immutable set search_path = '' as $$
  select case when p.mostrar_descuento and p.precio_descuento is not null
              then p.precio_descuento else p.precio end
$$;

-- 2.4 Fotos de producto (hasta 5, una es la portada)
create table public.producto_fotos (
  id          bigint generated always as identity primary key,
  producto_id bigint not null references public.productos(id) on delete cascade,
  ruta        text not null,                                -- ruta en Storage o en assets/ de GitHub
  orden       integer not null default 0,
  es_portada  boolean not null default false,
  es_prueba   boolean not null default false,
  creado_en   timestamptz not null default now()
);
create index producto_fotos_producto_idx on public.producto_fotos (producto_id);
-- Solo una portada por producto
create unique index producto_fotos_una_portada on public.producto_fotos (producto_id) where es_portada;


-- ---------- 3. Ventas ----------

-- 3.1 Clientes registrados (user_id enlaza con la cuenta de Supabase Auth;
--     los clientes de prueba no tienen cuenta y lo dejan vacío)
create table public.clientes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid unique references auth.users(id) on delete cascade,
  nombre         text not null check (length(trim(nombre)) between 1 and 80),
  apellido       text not null check (length(trim(apellido)) between 1 and 80),
  correo         text not null,
  celular        text not null check (celular ~ '^[0-9+ ]{7,16}$'),
  departamento   public.departamento_bo not null,
  es_prueba      boolean not null default false,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create trigger clientes_actualizado before update on public.clientes
  for each row execute function public.tocar_actualizado_en();

-- 3.2 Contador de códigos por año: HV-2026-0001, HV-2026-0002…
create table public.contador_pedidos (
  anio   integer primary key,
  ultimo integer not null default 0
);

-- 3.3 Pedidos (de clientes registrados o de invitados)
create table public.pedidos (
  id               bigint generated always as identity primary key,
  codigo           text not null unique,                    -- lo pone la regla de la sección 7
  cliente_id       uuid references public.clientes(id) on delete set null,  -- vacío = invitado
  nombre           text not null,
  apellido         text not null,
  correo           text not null,
  celular          text not null,
  departamento     public.departamento_bo not null,
  estado           public.estado_pedido not null default 'pendiente',
  total            numeric(12,2) not null default 0,
  stock_descontado boolean not null default false,          -- marca interna: evita descontar dos veces
  reabierto        boolean not null default false,          -- queda en rojo para siempre
  es_prueba        boolean not null default false,
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now()
);
create index pedidos_estado_idx on public.pedidos (estado);
create index pedidos_creado_idx on public.pedidos (creado_en desc);
create index pedidos_cliente_idx on public.pedidos (cliente_id);
create index pedidos_celular_idx on public.pedidos (celular, creado_en desc);

-- 3.4 Detalle del pedido (copia fija del nombre y precio de ese momento)
create table public.pedido_detalle (
  id              bigint generated always as identity primary key,
  pedido_id       bigint not null references public.pedidos(id) on delete cascade,
  producto_id     bigint references public.productos(id) on delete set null,
  nombre_producto text not null,
  precio_unitario numeric(12,2) not null check (precio_unitario >= 0),
  cantidad        integer not null check (cantidad between 1 and 999),
  subtotal        numeric(12,2) generated always as (precio_unitario * cantidad) stored
);
create index pedido_detalle_pedido_idx on public.pedido_detalle (pedido_id);
create index pedido_detalle_producto_idx on public.pedido_detalle (producto_id);

-- 3.5 Favoritos de clientes con sesión ("Para mi hogar" o "Futuros regalos")
create table public.favoritos (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  producto_id bigint not null references public.productos(id) on delete cascade,
  lista       text not null check (lista in ('hogar','regalos')),
  creado_en   timestamptz not null default now(),
  primary key (user_id, producto_id, lista)
);


-- ---------- 4. Equipo ----------

-- 4.1 Personal: el correo es la llave. Al entrar con ese correo, el sistema le da su cargo.
create table public.personal (
  id         bigint generated always as identity primary key,
  nombre     text not null check (length(trim(nombre)) between 1 and 120),
  correo     text not null,
  celular    text,
  rol        public.rol_personal not null,
  creado_en  timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create unique index personal_correo_unico on public.personal (lower(correo));
create trigger personal_actualizado before update on public.personal
  for each row execute function public.tocar_actualizado_en();

-- 4.2 Configuración: una sola fila (id = 1)
create table public.configuracion (
  id                        integer primary key default 1 check (id = 1),
  whatsapp_lapaz            text,     -- con código 591, ej. 59170000000
  whatsapp_interior         text,
  whatsapp_servicio_tecnico text,
  tiktok_url                text,
  facebook_url              text,
  instagram_url             text,
  pdf_privacidad            text,
  pdf_terminos              text,
  pdf_garantia              text,
  pdf_servicio_tecnico      text,
  categoria_respaldo_1      bigint references public.categorias(id) on delete set null,
  categoria_respaldo_2      bigint references public.categorias(id) on delete set null,
  actualizado_en            timestamptz not null default now()
);
create trigger configuracion_actualizado before update on public.configuracion
  for each row execute function public.tocar_actualizado_en();
insert into public.configuracion (id) values (1);

-- 4.3 Historial de movimientos (se llena solo; nadie puede editarlo ni borrarlo)
create table public.historial_movimientos (
  id          bigint generated always as identity primary key,
  fecha       timestamptz not null default now(),
  usuario_id  uuid,
  nombre      text not null,           -- nombre del trabajador, o "Cliente"/"Invitado"
  cargo       text not null,           -- Administrador Principal, Gestor de Inventario, Gestor de Pedidos…
  modulo      text not null,           -- Pedidos, Productos, Categorías y Marcas, Control de inventario…
  accion      text not null,           -- Crear, Editar, Eliminar, Cambio de estado
  registro    text,                    -- qué se tocó: nombre del producto, código del pedido…
  detalle     text not null,           -- descripción legible del cambio
  antes       jsonb,
  despues     jsonb
);
create index historial_fecha_idx on public.historial_movimientos (fecha desc);
create index historial_modulo_idx on public.historial_movimientos (modulo, fecha desc);


-- ---------- 5. Funciones de ayuda: quién es y qué rol tiene ----------

-- Correo del usuario conectado, solo si ya está verificado (Google o código por correo).
create function public.correo_verificado()
returns text language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u
  where u.id = auth.uid() and u.email_confirmed_at is not null
$$;

-- Fila del personal del usuario conectado (vacía si es cliente o invitado).
create function public.rol_actual()
returns text language sql stable security definer set search_path = '' as $$
  select p.rol::text from public.personal p
  where lower(p.correo) = public.correo_verificado()
$$;

create function public.es_superadmin()
returns boolean language sql stable set search_path = '' as $$
  select coalesce(public.rol_actual() = 'superadmin', false)
$$;

create function public.puede_inventario()
returns boolean language sql stable set search_path = '' as $$
  select coalesce(public.rol_actual() in ('superadmin','inventario'), false)
$$;

create function public.puede_pedidos()
returns boolean language sql stable set search_path = '' as $$
  select coalesce(public.rol_actual() in ('superadmin','pedidos'), false)
$$;

-- Nombre visible del cargo (para el panel y el historial).
create function public.nombre_cargo(r text)
returns text language sql immutable set search_path = '' as $$
  select case r when 'superadmin' then 'Administrador Principal'
                when 'inventario' then 'Gestor de Inventario'
                when 'pedidos'    then 'Gestor de Pedidos'
                else 'Cliente' end
$$;

-- Lo que el panel necesita saber al entrar: nombre y cargo (vacío si no es personal).
create function public.mi_perfil_personal()
returns table (nombre text, rol text, cargo text)
language sql stable security definer set search_path = '' as $$
  select p.nombre, p.rol::text, public.nombre_cargo(p.rol)
  from public.personal p
  where lower(p.correo) = public.correo_verificado()
$$;


-- ---------- 6. Reglas automáticas del Catálogo ----------

-- 6.1 Productos: campos que solo toca el Administrador Principal + límites.
create function public.reglas_productos()
returns trigger language plpgsql set search_path = '' as $$
declare
  hay_usuario boolean := auth.uid() is not null;   -- falso al correr scripts desde el SQL Editor
begin
  -- Descuento, oferta del día y Plantilla C manual: exclusivos del Administrador Principal
  if hay_usuario and not public.es_superadmin() then
    if tg_op = 'INSERT' then
      new.precio_descuento := null;
      new.mostrar_descuento := false;
      new.en_oferta_dia := false;
      new.elegido_plantilla_c := false;
    elsif new.precio_descuento is distinct from old.precio_descuento
       or new.mostrar_descuento is distinct from old.mostrar_descuento
       or new.en_oferta_dia is distinct from old.en_oferta_dia
       or new.elegido_plantilla_c is distinct from old.elegido_plantilla_c then
      raise exception 'Solo el Administrador Principal puede cambiar descuentos, ofertas del día y la selección de la Plantilla C.';
    end if;
  end if;

  -- Máximo 4 productos en oferta del día
  if new.en_oferta_dia and (tg_op = 'INSERT' or not old.en_oferta_dia) then
    if (select count(*) from public.productos where en_oferta_dia and id <> new.id) >= 4 then
      raise exception 'Ya hay 4 productos en oferta del día. Quita uno antes de agregar otro.';
    end if;
  end if;

  -- Máximo 4 productos elegidos para la Plantilla C en la misma categoría
  if new.elegido_plantilla_c and (tg_op = 'INSERT' or not old.elegido_plantilla_c
                                  or new.categoria_id is distinct from old.categoria_id) then
    if (select count(*) from public.productos
        where elegido_plantilla_c and categoria_id = new.categoria_id and id <> new.id) >= 4 then
      raise exception 'Esta categoría ya tiene 4 productos elegidos para la Plantilla C.';
    end if;
  end if;
  return new;
end $$;
create trigger productos_reglas before insert or update on public.productos
  for each row execute function public.reglas_productos();

-- 6.2 Fotos: máximo 5 por producto.
create function public.reglas_fotos()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.producto_fotos where producto_id = new.producto_id) >= 5 then
    raise exception 'Un producto puede tener como máximo 5 fotos.';
  end if;
  return new;
end $$;
create trigger fotos_reglas before insert on public.producto_fotos
  for each row execute function public.reglas_fotos();

-- 6.3 Categorías: el diseño de portada y Explora es exclusivo del Administrador Principal.
create function public.reglas_categorias()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not public.es_superadmin() then
    if tg_op = 'INSERT' then
      -- El Gestor de Inventario crea la categoría solo con su nombre; el diseño lo define el administrador
      new.icono := null; new.mostrar_en_explora := false; new.mostrar_en_portada := false;
      new.plantilla := null; new.orden_portada := 0; new.titulo := null; new.subtitulo := null;
      new.encabezado_negrita := null; new.encabezado := null; new.kicker := null; new.sello := null;
      new.texto_boton := 'Ver más'; new.imagen_pc := null; new.imagen_movil := null;
      new.seleccion_c := 'automatico'; new.palabras_filtro := '{}';
    elsif (new.icono, new.mostrar_en_explora, new.mostrar_en_portada, new.plantilla, new.orden_portada,
           new.titulo, new.subtitulo, new.encabezado_negrita, new.encabezado, new.kicker, new.sello,
           new.texto_boton, new.imagen_pc, new.imagen_movil, new.seleccion_c, new.palabras_filtro)
          is distinct from
          (old.icono, old.mostrar_en_explora, old.mostrar_en_portada, old.plantilla, old.orden_portada,
           old.titulo, old.subtitulo, old.encabezado_negrita, old.encabezado, old.kicker, old.sello,
           old.texto_boton, old.imagen_pc, old.imagen_movil, old.seleccion_c, old.palabras_filtro) then
      raise exception 'Solo el Administrador Principal puede cambiar el diseño de una categoría (portada, plantilla, Explora y filtros).';
    end if;
  end if;
  return new;
end $$;
create trigger categorias_reglas before insert or update on public.categorias
  for each row execute function public.reglas_categorias();

-- 6.4 Marcas: no se eliminan; las 8 de portada las elige solo el Administrador Principal.
create function public.reglas_marcas()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    -- Solo se permite borrar desde el SQL Editor (para limpiar datos de prueba)
    if auth.uid() is not null then
      raise exception 'Las marcas no se pueden eliminar, solo editar.';
    end if;
    return old;
  end if;

  if auth.uid() is not null and not public.es_superadmin() then
    if tg_op = 'INSERT' then
      new.en_portada := false; new.orden_portada := 0;
    elsif new.en_portada is distinct from old.en_portada
       or new.orden_portada is distinct from old.orden_portada then
      raise exception 'Solo el Administrador Principal elige las marcas de la portada.';
    end if;
  end if;

  if new.en_portada and (tg_op = 'INSERT' or not old.en_portada) then
    if (select count(*) from public.marcas where en_portada and id <> new.id) >= 8 then
      raise exception 'Ya hay 8 marcas en la portada. Quita una antes de agregar otra.';
    end if;
  end if;
  return new;
end $$;
create trigger marcas_reglas before insert or update or delete on public.marcas
  for each row execute function public.reglas_marcas();


-- ---------- 7. Reglas automáticas de Pedidos ----------

-- 7.1 Código correlativo por año: HV-2026-0006
create function public.poner_codigo_pedido()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_anio integer := extract(year from new.creado_en at time zone 'America/La_Paz')::integer;
  v_num  integer;
begin
  if new.codigo is null or new.codigo = '' then
    insert into public.contador_pedidos (anio, ultimo) values (v_anio, 1)
    on conflict (anio) do update set ultimo = public.contador_pedidos.ultimo + 1
    returning ultimo into v_num;
    new.codigo := 'HV-' || v_anio || '-' || lpad(v_num::text, 4, '0');
  end if;
  return new;
end $$;
create trigger pedidos_codigo before insert on public.pedidos
  for each row execute function public.poner_codigo_pedido();

-- 7.2 Stock: "Confirmado" descuenta; Enviado/Entregado no vuelven a descontar;
--     volver a Pendiente o Cancelado devuelve lo descontado; reabrir un cancelado queda marcado.
--     security definer: el Gestor de Pedidos no edita productos, pero su cambio de estado sí mueve el stock.
create function public.mover_stock_por_estado()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  vendido_antes boolean := old.estado in ('confirmado','enviado','entregado');
  vendido_ahora boolean := new.estado in ('confirmado','enviado','entregado');
  falta record;
begin
  if new.estado is not distinct from old.estado then
    return new;
  end if;

  -- Reabrir desde Cancelado: advertencia permanente
  if old.estado = 'cancelado' then
    new.reabierto := true;
  end if;

  -- Pasa a ser venta y todavía no se había descontado: revisar stock y descontar
  if vendido_ahora and not old.stock_descontado then
    select d.nombre_producto, sum(d.cantidad) - p.stock as faltan
      into falta
      from public.pedido_detalle d
      join public.productos p on p.id = d.producto_id
     where d.pedido_id = new.id
     group by d.producto_id, d.nombre_producto, p.stock
    having sum(d.cantidad) > p.stock
     limit 1;
    if found then
      raise exception 'Faltan % unidades de «%». Actualiza el stock primero.', falta.faltan, falta.nombre_producto;
    end if;

    update public.productos p
       set stock = p.stock - x.cant
      from (select producto_id, sum(cantidad) as cant
              from public.pedido_detalle
             where pedido_id = new.id and producto_id is not null
             group by producto_id) x
     where p.id = x.producto_id;
    new.stock_descontado := true;

  -- Deja de ser venta (Pendiente o Cancelado) y ya se había descontado: devolver
  elsif not vendido_ahora and old.stock_descontado then
    update public.productos p
       set stock = p.stock + x.cant
      from (select producto_id, sum(cantidad) as cant
              from public.pedido_detalle
             where pedido_id = new.id and producto_id is not null
             group by producto_id) x
     where p.id = x.producto_id;
    new.stock_descontado := false;
  end if;

  new.actualizado_en := now();
  return new;
end $$;
create trigger pedidos_stock before update on public.pedidos
  for each row execute function public.mover_stock_por_estado();


-- ---------- 8. Reglas automáticas del Personal ----------
-- Nadie se elimina a sí mismo y nunca quedan cero Administradores Principales.
create function public.reglas_personal()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if auth.uid() is not null and lower(old.correo) = public.correo_verificado() then
      raise exception 'No puedes eliminarte a ti mismo.';
    end if;
    if old.rol = 'superadmin'
       and (select count(*) from public.personal where rol = 'superadmin' and id <> old.id) = 0 then
      raise exception 'Debe quedar al menos un Administrador Principal.';
    end if;
    return old;
  end if;

  -- UPDATE: quitarle el cargo al último administrador
  if old.rol = 'superadmin' and new.rol <> 'superadmin'
     and (select count(*) from public.personal where rol = 'superadmin' and id <> old.id) = 0 then
    raise exception 'Debe quedar al menos un Administrador Principal.';
  end if;
  new.correo := lower(trim(new.correo));
  return new;
end $$;
create trigger personal_reglas before update or delete on public.personal
  for each row execute function public.reglas_personal();

-- Correo siempre en minúsculas al crear.
create function public.personal_correo_minusculas()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.correo := lower(trim(new.correo));
  return new;
end $$;
create trigger personal_insert before insert on public.personal
  for each row execute function public.personal_correo_minusculas();


-- ---------- 9. Historial de movimientos automático ----------
-- Se ejecuta después de cada cambio en las tablas administradas.
-- Registra quién, cargo, módulo, acción, detalle legible y los valores antes/después.
-- No registra lo que se corre desde el SQL Editor (datos de prueba) salvo pedidos nuevos.
create function public.registrar_movimiento()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_rol     text := public.rol_actual();
  v_nombre  text;
  v_cargo   text;
  v_modulo  text;
  v_accion  text;
  v_reg     text;
  v_detalle text := '';
  v_antes   jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_despues jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  k         text;
  ignorar   text[] := array['actualizado_en','creado_en'];
begin
  -- Quién lo hizo
  if v_rol is not null then
    select p.nombre into v_nombre from public.personal p where lower(p.correo) = public.correo_verificado();
    v_cargo := public.nombre_cargo(v_rol);
  elsif tg_table_name = 'pedidos' and tg_op = 'INSERT' then
    -- Pedido nuevo de un cliente o invitado (los pedidos de prueba no se registran)
    if (v_despues ->> 'es_prueba')::boolean then
      return null;
    end if;
    v_nombre := (v_despues ->> 'nombre') || ' ' || (v_despues ->> 'apellido');
    v_cargo  := case when v_despues ->> 'cliente_id' is null then 'Invitado' else 'Cliente' end;
  else
    return null;   -- cambios hechos desde el SQL Editor o por clientes en su perfil: no se registran
  end if;

  -- Módulo y nombre del registro tocado
  v_modulo := case tg_table_name
    when 'pedidos' then 'Pedidos'
    when 'productos' then 'Productos'
    when 'producto_fotos' then 'Productos'
    when 'categorias' then 'Categorías y Marcas'
    when 'marcas' then 'Categorías y Marcas'
    when 'personal' then 'Roles de trabajadores'
    when 'configuracion' then 'Configuración'
    else tg_table_name end;
  v_reg := coalesce(v_despues, v_antes) ->> case tg_table_name
    when 'pedidos' then 'codigo'
    when 'producto_fotos' then 'ruta'
    when 'configuracion' then 'id'
    else 'nombre' end;
  v_accion := case tg_op when 'INSERT' then 'Crear' when 'DELETE' then 'Eliminar' else 'Editar' end;

  -- Detalle legible: "campo: antes → después" de cada dato que cambió
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(v_despues) loop
      if not (k = any(ignorar)) and (v_antes -> k) is distinct from (v_despues -> k) then
        v_detalle := v_detalle || case when v_detalle = '' then '' else '; ' end
                     || k || ': ' || coalesce(v_antes ->> k, '—') || ' → ' || coalesce(v_despues ->> k, '—');
      end if;
    end loop;
    if v_detalle = '' then return null; end if;
    if tg_table_name = 'pedidos' and (v_antes ->> 'estado') is distinct from (v_despues ->> 'estado') then
      v_accion := 'Cambio de estado';
    end if;
    -- Un cambio solo de stock pertenece al Control de inventario
    if tg_table_name = 'productos' and v_detalle like 'stock:%' and position(';' in v_detalle) = 0 then
      v_modulo := 'Control de inventario';
    end if;
  elsif tg_op = 'INSERT' then
    v_detalle := 'Se creó ' || coalesce(v_reg, 'un registro');
  else
    v_detalle := 'Se eliminó ' || coalesce(v_reg, 'un registro');
  end if;

  insert into public.historial_movimientos (usuario_id, nombre, cargo, modulo, accion, registro, detalle, antes, despues)
  values (auth.uid(), coalesce(v_nombre, 'Sin nombre'), v_cargo, v_modulo, v_accion, v_reg, v_detalle, v_antes, v_despues);
  return null;
end $$;

create trigger historial_pedidos after insert or update or delete on public.pedidos
  for each row execute function public.registrar_movimiento();
create trigger historial_productos after insert or update or delete on public.productos
  for each row execute function public.registrar_movimiento();
create trigger historial_fotos after insert or delete on public.producto_fotos
  for each row execute function public.registrar_movimiento();
create trigger historial_categorias after insert or update or delete on public.categorias
  for each row execute function public.registrar_movimiento();
create trigger historial_marcas after insert or update on public.marcas
  for each row execute function public.registrar_movimiento();
create trigger historial_personal after insert or update or delete on public.personal
  for each row execute function public.registrar_movimiento();
create trigger historial_configuracion after update on public.configuracion
  for each row execute function public.registrar_movimiento();

-- La bitácora es inmutable: nadie la edita ni la borra desde la página o el panel
-- (ni siquiera el administrador). Única excepción: el dueño del proyecto desde el
-- SQL Editor de Supabase, para limpiar las pruebas antes del lanzamiento (04_borrar_datos_prueba.sql).
create function public.bitacora_inmutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  if session_user in ('postgres','supabase_admin') and auth.uid() is null then
    return old;
  end if;
  raise exception 'El historial de movimientos no se puede editar ni borrar.';
end $$;
create trigger historial_inmutable before update or delete on public.historial_movimientos
  for each row execute function public.bitacora_inmutable();


-- ---------- 10. Funciones que usa la tienda ----------

-- 10.1 Crear pedido (invitados y clientes). El total lo calcula la base de datos
--      con los precios reales; el navegador solo manda qué productos y cuántos.
--      p_items: [{"producto_id": 12, "cantidad": 2}, …]
create function public.crear_pedido(
  p_nombre text, p_apellido text, p_correo text, p_celular text,
  p_departamento text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_pedido  public.pedidos;
  v_cliente uuid;
  v_item    jsonb;
  v_prod    public.productos;
  v_cant    integer;
  v_total   numeric(12,2) := 0;
begin
  -- Datos obligatorios
  if coalesce(trim(p_nombre),'') = '' or coalesce(trim(p_apellido),'') = ''
     or coalesce(trim(p_correo),'') = '' or coalesce(trim(p_celular),'') = '' then
    raise exception 'Completa nombre, apellido, correo y teléfono.';
  end if;
  if p_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El correo no es válido.';
  end if;
  if p_celular !~ '^[0-9+ ]{7,16}$' then
    raise exception 'El teléfono no es válido.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El carrito está vacío.';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Un pedido puede tener como máximo 50 productos distintos.';
  end if;

  -- Freno anti-spam: máximo 5 pedidos por teléfono cada 10 minutos
  if (select count(*) from public.pedidos
      where celular = trim(p_celular) and creado_en > now() - interval '10 minutes') >= 5 then
    raise exception 'Demasiados pedidos seguidos. Espera unos minutos e inténtalo de nuevo.';
  end if;

  -- Cliente registrado (si inició sesión)
  select c.id into v_cliente from public.clientes c where c.user_id = auth.uid();

  insert into public.pedidos (cliente_id, nombre, apellido, correo, celular, departamento)
  values (v_cliente, trim(p_nombre), trim(p_apellido), lower(trim(p_correo)), trim(p_celular),
          p_departamento::public.departamento_bo)
  returning * into v_pedido;

  -- Cada producto con su precio de este momento
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_cant := (v_item ->> 'cantidad')::integer;
    if v_cant is null or v_cant < 1 or v_cant > 999 then
      raise exception 'Cantidad no válida.';
    end if;
    select * into v_prod from public.productos
     where id = (v_item ->> 'producto_id')::bigint and categoria_id is not null;
    if not found then
      raise exception 'Uno de los productos ya no está disponible. Revisa tu carrito.';
    end if;
    insert into public.pedido_detalle (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad)
    values (v_pedido.id, v_prod.id, v_prod.nombre, public.precio_final(v_prod), v_cant);
    v_total := v_total + public.precio_final(v_prod) * v_cant;
  end loop;

  update public.pedidos set total = v_total where id = v_pedido.id;

  -- Lo que necesita la tienda para el PDF y el mensaje de WhatsApp
  return jsonb_build_object(
    'codigo', v_pedido.codigo,
    'fecha', v_pedido.creado_en,
    'nombre', v_pedido.nombre, 'apellido', v_pedido.apellido,
    'correo', v_pedido.correo, 'celular', v_pedido.celular,
    'departamento', v_pedido.departamento,
    'total', v_total,
    'items', (select jsonb_agg(jsonb_build_object(
                'producto', nombre_producto, 'precio', precio_unitario,
                'cantidad', cantidad, 'subtotal', subtotal) order by id)
              from public.pedido_detalle where pedido_id = v_pedido.id));
end $$;

-- 10.2 "Mis pedidos" del cliente con sesión: código, fecha, total y detalle. SIN estado.
create function public.mis_pedidos()
returns table (codigo text, fecha timestamptz, total numeric, departamento text, items jsonb)
language sql stable security definer set search_path = '' as $$
  select p.codigo, p.creado_en, p.total, p.departamento::text,
         (select jsonb_agg(jsonb_build_object('producto', d.nombre_producto, 'precio', d.precio_unitario,
                                              'cantidad', d.cantidad, 'subtotal', d.subtotal) order by d.id)
            from public.pedido_detalle d where d.pedido_id = p.id)
    from public.pedidos p
    join public.clientes c on c.id = p.cliente_id
   where c.user_id = auth.uid()
   order by p.creado_en desc
$$;

-- 10.3 Unidades vendidas por producto (Confirmado + Enviado + Entregado).
--      Pública: solo números, sin datos de clientes. Ordena carruseles y "más vendidos".
create function public.ventas_por_producto()
returns table (producto_id bigint, unidades bigint)
language sql stable security definer set search_path = '' as $$
  select d.producto_id, sum(d.cantidad)::bigint
    from public.pedido_detalle d
    join public.pedidos p on p.id = d.pedido_id
   where p.estado in ('confirmado','enviado','entregado') and d.producto_id is not null
   group by d.producto_id
$$;

-- 10.4 Las 2 categorías más vendidas para los botones del encabezado.
--      Si todavía no hay ventas, completa con las 2 de respaldo de Configuración.
create function public.categorias_mas_vendidas()
returns table (id bigint, nombre text, slug text, unidades bigint)
language sql stable security definer set search_path = '' as $$
  with ventas as (
    select pr.categoria_id, sum(v.unidades)::bigint as unidades
      from public.ventas_por_producto() v
      join public.productos pr on pr.id = v.producto_id
     where pr.categoria_id is not null
     group by pr.categoria_id
  ), candidatas as (
    select c.id, c.nombre, c.slug, coalesce(v.unidades, 0) as unidades,
           case when c.id = cf.categoria_respaldo_1 then 1
                when c.id = cf.categoria_respaldo_2 then 2 else 3 end as respaldo
      from public.categorias c
      cross join public.configuracion cf
      left join ventas v on v.categoria_id = c.id
  )
  select id, nombre, slug, unidades from candidatas
   order by unidades desc, respaldo, id
   limit 2
$$;
