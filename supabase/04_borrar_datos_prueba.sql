-- =============================================================
-- HOMEVERDE — Base de datos (Supabase / PostgreSQL)
-- Archivo 4 de 4: BORRAR LOS DATOS DE PRUEBA (solo antes del lanzamiento real)
--
-- ⚠️ No correr hasta que se decida lanzar la tienda. Borra para siempre:
--   · los pedidos, clientes, productos y fotos marcados como prueba,
--   · todo el historial de movimientos (para empezar la bitácora limpia),
--   · el contador de códigos si no quedan pedidos reales (el próximo será HV-AAAA-0001).
-- No toca: categorías, marcas, configuración ni personal.
-- Solo funciona desde el SQL Editor de Supabase (el panel no puede borrar el historial).
-- =============================================================

begin;

-- 1. Pedidos de prueba (su detalle se borra solo)
delete from public.pedidos where es_prueba;

-- 2. Clientes de prueba
delete from public.clientes where es_prueba;

-- 3. Fotos y productos de prueba
delete from public.producto_fotos where es_prueba;
delete from public.productos where es_prueba;

-- 4. Historial de la etapa de pruebas
delete from public.historial_movimientos;

-- 5. Contador de códigos: si no quedan pedidos reales, vuelve a empezar
delete from public.contador_pedidos
 where not exists (select 1 from public.pedidos);

commit;

-- Resumen después de limpiar
select 'productos' as tabla, count(*) from public.productos
union all select 'clientes', count(*) from public.clientes
union all select 'pedidos', count(*) from public.pedidos
union all select 'historial', count(*) from public.historial_movimientos;
