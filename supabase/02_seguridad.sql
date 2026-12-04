-- =============================================================
-- HOMEVERDE — Base de datos (Supabase / PostgreSQL)
-- Archivo 2 de 4: SEGURIDAD (permisos por rol) Y ARCHIVOS (Storage)
--
-- Correr DESPUÉS de 01_estructura.sql.
--
-- Cómo funciona la seguridad:
--   · "anon" = visitante o invitado (sin sesión).
--   · "authenticated" = cualquiera con sesión: clientes Y trabajadores.
--   · Las políticas RLS deciden fila por fila qué puede ver o cambiar cada uno,
--     usando es_superadmin(), puede_inventario() y puede_pedidos() (archivo 1, sección 5).
--
-- Índice
--   1. Activar RLS en todas las tablas
--   2. Permisos base (qué tablas puede tocar la página)
--   3. Políticas del Catálogo
--   4. Políticas de Ventas
--   5. Políticas del Equipo
--   6. Funciones que puede llamar la página
--   7. Storage: carpetas y quién sube archivos
-- =============================================================


-- ---------- 1. Activar RLS en todas las tablas ----------
alter table public.categorias            enable row level security;
alter table public.marcas                enable row level security;
alter table public.productos             enable row level security;
alter table public.producto_fotos        enable row level security;
alter table public.clientes              enable row level security;
alter table public.contador_pedidos      enable row level security;
alter table public.pedidos               enable row level security;
alter table public.pedido_detalle        enable row level security;
alter table public.favoritos             enable row level security;
alter table public.personal              enable row level security;
alter table public.configuracion         enable row level security;
alter table public.historial_movimientos enable row level security;


-- ---------- 2. Permisos base ----------
-- Primero se quita todo y luego se da solo lo necesario.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
grant usage on schema public to anon, authenticated;

-- Lectura pública del catálogo y la configuración
grant select on public.categorias, public.marcas, public.productos,
                public.producto_fotos, public.configuracion
  to anon, authenticated;

-- Escritura del catálogo (el filtro real por rol está en las políticas)
grant insert, update, delete on public.categorias, public.productos, public.producto_fotos
  to authenticated;
grant insert, update on public.marcas to authenticated;          -- sin delete: las marcas no se eliminan
grant update on public.configuracion to authenticated;

-- Ventas
grant select, insert, update on public.clientes to authenticated;
grant select on public.pedidos, public.pedido_detalle to authenticated;
grant update (estado) on public.pedidos to authenticated;        -- el panel solo cambia el estado
grant select, insert, delete on public.favoritos to authenticated;

-- Equipo
grant select, insert, update, delete on public.personal to authenticated;
grant select on public.historial_movimientos to authenticated;   -- sin insert/update/delete: solo la regla automática escribe

-- Números automáticos (id) al crear filas
grant usage on all sequences in schema public to authenticated;


-- ---------- 3. Políticas del Catálogo ----------

-- Categorías: todos las ven; Admin principal y Gestor de inventario las administran.
create policy categorias_ver on public.categorias
  for select to anon, authenticated using (true);
create policy categorias_crear on public.categorias
  for insert to authenticated with check (public.puede_inventario());
create policy categorias_editar on public.categorias
  for update to authenticated using (public.puede_inventario()) with check (public.puede_inventario());
create policy categorias_eliminar on public.categorias
  for delete to authenticated using (public.puede_inventario());

-- Marcas: todos las ven; se crean y editan; no se eliminan.
create policy marcas_ver on public.marcas
  for select to anon, authenticated using (true);
create policy marcas_crear on public.marcas
  for insert to authenticated with check (public.puede_inventario());
create policy marcas_editar on public.marcas
  for update to authenticated using (public.puede_inventario()) with check (public.puede_inventario());

-- Productos: la tienda ve los que tienen categoría; el personal de inventario ve todos ("Sin categoría" incluido).
create policy productos_ver on public.productos
  for select to anon, authenticated using (categoria_id is not null or public.puede_inventario());
create policy productos_crear on public.productos
  for insert to authenticated with check (public.puede_inventario());
create policy productos_editar on public.productos
  for update to authenticated using (public.puede_inventario()) with check (public.puede_inventario());
create policy productos_eliminar on public.productos
  for delete to authenticated using (public.puede_inventario());

-- Fotos: se ven si su producto se ve.
create policy fotos_ver on public.producto_fotos
  for select to anon, authenticated using (
    exists (select 1 from public.productos p where p.id = producto_id));
create policy fotos_crear on public.producto_fotos
  for insert to authenticated with check (public.puede_inventario());
create policy fotos_editar on public.producto_fotos
  for update to authenticated using (public.puede_inventario()) with check (public.puede_inventario());
create policy fotos_eliminar on public.producto_fotos
  for delete to authenticated using (public.puede_inventario());


-- ---------- 4. Políticas de Ventas ----------

-- Clientes: cada uno ve y edita solo su perfil; Admin principal y Gestor de pedidos ven todos.
create policy clientes_ver on public.clientes
  for select to authenticated using (user_id = auth.uid() or public.puede_pedidos());
create policy clientes_crear on public.clientes
  for insert to authenticated with check (user_id = auth.uid());
create policy clientes_editar on public.clientes
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Pedidos: solo Admin principal y Gestor de pedidos. Los clientes usan mis_pedidos() (sin estado)
-- y los pedidos nuevos entran solo por crear_pedido().
create policy pedidos_ver on public.pedidos
  for select to authenticated using (public.puede_pedidos());
create policy pedidos_cambiar_estado on public.pedidos
  for update to authenticated using (public.puede_pedidos()) with check (public.puede_pedidos());
create policy detalle_ver on public.pedido_detalle
  for select to authenticated using (public.puede_pedidos());

-- Favoritos: cada cliente solo los suyos.
create policy favoritos_ver on public.favoritos
  for select to authenticated using (user_id = auth.uid());
create policy favoritos_crear on public.favoritos
  for insert to authenticated with check (user_id = auth.uid());
create policy favoritos_eliminar on public.favoritos
  for delete to authenticated using (user_id = auth.uid());

-- contador_pedidos: sin políticas = nadie lo toca desde la página (solo la regla automática).


-- ---------- 5. Políticas del Equipo ----------

-- Personal: el Administrador Principal administra; cada trabajador ve su propia fila.
create policy personal_ver on public.personal
  for select to authenticated using (public.es_superadmin() or lower(correo) = public.correo_verificado());
create policy personal_crear on public.personal
  for insert to authenticated with check (public.es_superadmin());
create policy personal_editar on public.personal
  for update to authenticated using (public.es_superadmin()) with check (public.es_superadmin());
create policy personal_eliminar on public.personal
  for delete to authenticated using (public.es_superadmin());

-- Configuración: todos la leen (WhatsApp, redes, PDF); solo el Administrador Principal la cambia.
create policy configuracion_ver on public.configuracion
  for select to anon, authenticated using (true);
create policy configuracion_editar on public.configuracion
  for update to authenticated using (public.es_superadmin()) with check (public.es_superadmin());

-- Historial: solo el Administrador Principal lo lee. Nadie escribe (no hay políticas de escritura).
create policy historial_ver on public.historial_movimientos
  for select to authenticated using (public.es_superadmin());


-- ---------- 6. Funciones que puede llamar la página ----------
grant execute on function public.crear_pedido(text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.ventas_por_producto()     to anon, authenticated;
grant execute on function public.categorias_mas_vendidas() to anon, authenticated;
grant execute on function public.precio_final(public.productos) to anon, authenticated;
grant execute on function public.mis_pedidos()            to authenticated;
grant execute on function public.mi_perfil_personal()     to authenticated;
-- Las usan las políticas y el panel
grant execute on function public.correo_verificado(), public.rol_actual(), public.es_superadmin(),
                          public.puede_inventario(), public.puede_pedidos(), public.nombre_cargo(text)
  to anon, authenticated;


-- ---------- 7. Storage: carpetas y quién sube archivos ----------
-- 4 carpetas públicas (cualquiera puede VER los archivos; subir depende del rol).
-- Fotos: máximo 5 MB, solo imágenes. Documentos: máximo 10 MB, solo PDF.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('productos',  'productos',  true, 5242880,  array['image/webp','image/jpeg','image/png']),
  ('marcas',     'marcas',     true, 5242880,  array['image/webp','image/jpeg','image/png']),
  ('categorias', 'categorias', true, 5242880,  array['image/webp','image/jpeg','image/png']),
  ('documentos', 'documentos', true, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- Fotos de productos y logos de marcas: Admin principal y Gestor de inventario
create policy storage_inventario_subir on storage.objects
  for insert to authenticated
  with check (bucket_id in ('productos','marcas') and public.puede_inventario());
create policy storage_inventario_editar on storage.objects
  for update to authenticated
  using (bucket_id in ('productos','marcas') and public.puede_inventario())
  with check (bucket_id in ('productos','marcas') and public.puede_inventario());
create policy storage_inventario_borrar on storage.objects
  for delete to authenticated
  using (bucket_id in ('productos','marcas') and public.puede_inventario());

-- Imágenes de categorías y los 4 PDF: solo Administrador Principal
create policy storage_admin_subir on storage.objects
  for insert to authenticated
  with check (bucket_id in ('categorias','documentos') and public.es_superadmin());
create policy storage_admin_editar on storage.objects
  for update to authenticated
  using (bucket_id in ('categorias','documentos') and public.es_superadmin())
  with check (bucket_id in ('categorias','documentos') and public.es_superadmin());
create policy storage_admin_borrar on storage.objects
  for delete to authenticated
  using (bucket_id in ('categorias','documentos') and public.es_superadmin());

-- El panel necesita listar lo que ya subió (para reemplazar o borrar)
create policy storage_personal_listar on storage.objects
  for select to authenticated
  using (bucket_id in ('productos','marcas','categorias','documentos') and public.rol_actual() is not null);
