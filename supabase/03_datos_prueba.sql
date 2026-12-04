-- =============================================================
-- HOMEVERDE — Base de datos (Supabase / PostgreSQL)
-- Archivo 3 de 4: DATOS INICIALES Y DATOS DE PRUEBA
--
-- Correr DESPUÉS de 02_seguridad.sql.
--
-- Qué es real y qué es de prueba:
--   · REALES (se quedan): las 5 categorías oficiales, las 15 marcas,
--     la configuración y el primer Administrador Principal.
--   · DE PRUEBA (es_prueba = true): 41 productos, 15 clientes ficticios
--     y 60 pedidos. Se borran todos juntos con 04_borrar_datos_prueba.sql.
--
-- Índice
--   1. Categorías oficiales
--   2. Marcas
--   3. Configuración y primer Administrador Principal
--   4. Productos de prueba (y sus fotos actuales de assets/)
--   5. Clientes de prueba
--   6. Pedidos de prueba (de junio a hoy, en los 5 estados)
-- =============================================================


-- ---------- 1. Categorías oficiales ----------
-- Los íconos de las 4 categorías animadas ya existen en la página (íconos SVG);
-- por eso "icono" queda vacío en ellas.
insert into public.categorias
  (nombre, slug, mostrar_en_explora, mostrar_en_portada, plantilla, orden_portada,
   titulo, subtitulo, encabezado_negrita, encabezado, kicker, sello, imagen_pc, imagen_movil, palabras_filtro)
values
  ('Línea Blanca', 'linea_blanca', true, true, 'A', 1,
   'Línea Blanca', 'Grandes productos en nuestra línea blanca', null, 'Los destacados de esta semana', null,
   'Productos Home Verde',
   'assets/categorias/linea_blanca/prod_blpc.jpg', 'assets/categorias/linea_blanca/prod_blmovil.jpg',
   array['Refrigerador','Lavadora','Cocina','Congeladora','No Frost','Inverter']),
  ('Televisores', 'televisores', true, true, 'B', 2,
   'Televisores', null, 'Equípate', 'con nuestra línea de televisores', null, null,
   'assets/categorias/linea_negra/prod_lnpc.jpg', 'assets/categorias/linea_negra/prod_lnmovil.jpg',
   array['32"','43"','50"','55"','65"','75"','LED','QLED','Mini LED','OLED','Google TV']),
  ('Tecnología', 'tecnologia', false, true, 'C', 3,
   'Tecnología', null, 'Conoce', 'nuestros productos tecnológicos', 'Tecnología en Home Verde', null,
   'assets/categorias/tecnologia_hogar/prod_tecfondopc.jpg', 'assets/categorias/tecnologia_hogar/prod_tecmovil.jpg',
   array['Laptop','Tablet','Celular','Consola','Smartwatch','128 GB','256 GB']),
  ('Electrodomésticos', 'electrodomesticos', true, false, null, 0,
   'Electrodomésticos', null, null, null, null, null, null, null,
   array['Freidora de aire','Licuadora','Cafetera','Plancha','Aspiradora','Batidora']),
  ('Sonido y Audio', 'sonido_audio', true, false, null, 0,
   'Sonido y Audio', null, null, null, null, null, null, null,
   array['Bluetooth','Parlante','Audífonos','Barra de sonido','Karaoke']);


-- ---------- 2. Marcas ----------
-- Las 8 primeras salen en la portada, en este orden (igual que hoy en la página).
insert into public.marcas (nombre, slug, logo, en_portada, orden_portada) values
  ('Sony',        'sony',        'assets/logo_marcas/sony.png',        true, 1),
  ('Samsung',     'samsung',     'assets/logo_marcas/samsung.png',     true, 2),
  ('LG',          'lg',          'assets/logo_marcas/lg.png',          true, 3),
  ('JVC',         'jvc',         'assets/logo_marcas/jvc.png',         true, 4),
  ('JBL',         'jbl',         'assets/logo_marcas/jbl.png',         true, 5),
  ('Xiaomi',      'xiaomi',      'assets/logo_marcas/xiaomi.png',      true, 6),
  ('Hisense',     'hisense',     'assets/logo_marcas/hisense.png',     true, 7),
  ('TCL',         'tcl',         'assets/logo_marcas/tcl.png',         true, 8),
  ('Daewoo',      'daewoo',      'assets/logo_marcas/daewoo.png',      false, 0),
  ('Electrolux',  'electrolux',  'assets/logo_marcas/electrolux.png',  false, 0),
  ('Indurama',    'indurama',    'assets/logo_marcas/indurama.png',    false, 0),
  ('Mabe',        'mabe',        'assets/logo_marcas/mabe.png',        false, 0),
  ('Oster',       'oster',       'assets/logo_marcas/oster.png',       false, 0),
  ('RCA',         'rca',         'assets/logo_marcas/rca.png',         false, 0),
  ('Westinghouse','westin',      'assets/logo_marcas/westin.png',      false, 0);


-- ---------- 3. Configuración y primer Administrador Principal ----------
-- Los números de WhatsApp, redes y PDF se cargan después desde el panel.
update public.configuracion set
  categoria_respaldo_1 = (select id from public.categorias where slug = 'televisores'),
  categoria_respaldo_2 = (select id from public.categorias where slug = 'linea_blanca')
where id = 1;

-- El correo real del primer administrador NO se guarda en GitHub (el repositorio es público):
-- antes de correr este archivo en un proyecto nuevo, reemplazar CORREO_DEL_ADMINISTRADOR.
insert into public.personal (nombre, correo, rol)
values ('Administrador Principal', 'CORREO_DEL_ADMINISTRADOR', 'superadmin');


-- ---------- 4. Productos de prueba ----------
-- Columnas: nombre, descripción, categoría, marca, precio, precio de descuento,
-- mostrar descuento, oferta del día, stock, garantía, foto (vacía = logo de Home Verde).
-- "n" conserva el orden de la lista: así el ID automático sigue este mismo orden (1, 2, 3…).
with lista(nombre, descripcion, cat, marca, precio, precio_desc, mostrar, oferta, stock, garantia, foto) as (values
  -- Línea Blanca
  ('Refrigerador No Frost 2 puertas 360 L acero inoxidable', 'Refrigerador No Frost de 360 litros, 2 puertas, acabado en acero inoxidable, dispensador de agua y control digital de temperatura.', 'linea_blanca', 'lg', 5499, 4799, true, false, 12, '1 año', 'assets/categorias/linea_blanca/prod_bl1.png'),
  ('Aire acondicionado split Inverter 12000 BTU frío/calor', 'Aire acondicionado split Inverter de 12000 BTU con modo frío y calor, bajo consumo y control remoto.', 'linea_blanca', 'samsung', 3999, 3399, true, true, 8, '1 año', 'assets/categorias/linea_blanca/prod_bl2.png'),
  ('Horno microondas digital 25 L con grill', 'Microondas digital de 25 litros con función grill, 10 niveles de potencia y descongelado rápido.', 'linea_blanca', 'daewoo', 1199, 949, true, false, 25, '1 año', 'assets/categorias/linea_blanca/prod_bl3.png'),
  ('Cocina a gas 4 hornallas con horno 60 cm inox', 'Cocina a gas de 60 cm con 4 hornallas, horno con visor y encendido eléctrico, acabado inoxidable.', 'linea_blanca', 'indurama', 3299, 2799, true, false, 4, '1 año', 'assets/categorias/linea_blanca/prodbl4.png'),
  ('Lavadora carga superior 17 kg Inverter', 'Lavadora de carga superior de 17 kg con motor Inverter, 12 programas de lavado y tapa de vidrio templado.', 'linea_blanca', 'mabe', 4299, null, false, false, 9, '1 año', null),
  ('Refrigerador Top Mount 250 L Frost', 'Refrigerador Top Mount de 250 litros con congelador superior y repisas de vidrio templado.', 'linea_blanca', 'electrolux', 3599, 3299, true, false, 15, '1 año', null),
  ('Lavaseca carga frontal 10,5 kg Inverter', 'Lavaseca de carga frontal de 10,5 kg de lavado y 7 kg de secado, motor Inverter y vapor higiénico.', 'linea_blanca', 'samsung', 6999, null, false, false, 3, '2 años', null),
  ('Congeladora horizontal 300 L', 'Congeladora horizontal de 300 litros con doble función congelador/refrigerador y cerradura.', 'linea_blanca', 'indurama', 3899, null, false, false, 6, '1 año', null),
  ('Cocina eléctrica vitrocerámica 4 hornallas', 'Cocina eléctrica de 60 cm con cubierta vitrocerámica, 4 zonas de calor y horno de convección.', 'linea_blanca', 'mabe', 2899, 2599, false, false, 10, '1 año', null),
  -- Televisores
  ('Televisor 43 pulgadas LG Smart TV Full HD webOS', 'Smart TV LED de 43" Full HD con webOS, Wi-Fi, HDMI y USB. Ideal para dormitorio.', 'televisores', 'lg', 2999, 2499, true, false, 20, '1 año', 'assets/categorias/linea_negra/prod_ln1.png'),
  ('Televisor 55 pulgadas Samsung Crystal UHD 4K', 'Smart TV LED de 55" Crystal UHD 4K con HDR, Tizen y control por voz.', 'televisores', 'samsung', 5499, 4699, true, true, 14, '1 año', 'assets/categorias/linea_negra/prod_ln2.png'),
  ('Televisor 65 pulgadas Xiaomi A Pro QLED 4K Google TV', 'Smart TV QLED de 65" 4K con Google TV, Dolby Vision y sonido Dolby Audio.', 'televisores', 'xiaomi', 7999, 6799, true, false, 7, '1 año', 'assets/categorias/linea_negra/prod_ln3.png'),
  ('Televisor 32 pulgadas JVC HD Android TV', 'Smart TV LED de 32" HD con Android TV, Chromecast integrado y Wi-Fi.', 'televisores', 'jvc', 1899, 1499, true, false, 30, '1 año', 'assets/categorias/linea_negra/prod_ln4.png'),
  ('Televisor 50 pulgadas TCL QLED 4K Google TV', 'Smart TV QLED de 50" 4K con Google TV, HDR10+ y modo juego.', 'televisores', 'tcl', 4299, null, false, false, 11, '1 año', null),
  ('Televisor 55 pulgadas Hisense Mini LED 4K', 'Smart TV Mini LED de 55" 4K con atenuación local, 144 Hz y Dolby Atmos.', 'televisores', 'hisense', 6499, 5999, true, false, 5, '2 años', null),
  ('Televisor 65 pulgadas Sony Bravia OLED 4K', 'Smart TV OLED de 65" 4K con procesador Cognitive XR y Google TV.', 'televisores', 'sony', 15999, null, false, false, 2, '2 años', null),
  ('Televisor 43 pulgadas RCA LED Full HD Smart', 'Smart TV LED de 43" Full HD con aplicaciones de streaming y 2 HDMI.', 'televisores', 'rca', 2199, null, false, false, 18, '1 año', null),
  ('Televisor 75 pulgadas Samsung QLED 4K', 'Smart TV QLED de 75" 4K con Quantum Dot, HDR y Object Tracking Sound.', 'televisores', 'samsung', 13999, 12999, true, false, 3, '2 años', null),
  ('Televisor 32 pulgadas Westinghouse LED HD', 'Televisor LED de 32" HD con sintonizador digital, HDMI y USB.', 'televisores', 'westin', 1399, null, false, false, 22, '1 año', null),
  -- Tecnología
  ('Laptop ultradelgada 13 pulgadas 8 GB / 256 GB', 'Laptop de 13" ultradelgada con 8 GB de RAM, SSD de 256 GB y batería de larga duración.', 'tecnologia', 'xiaomi', 7999, 6999, true, false, 6, '1 año', 'assets/categorias/tecnologia_hogar/prod_tec4.png'),
  ('Tablet 11 pulgadas 128 GB con lápiz', 'Tablet de 11" con 128 GB de almacenamiento, lápiz incluido y pantalla de 90 Hz.', 'tecnologia', 'samsung', 2899, 2399, true, false, 9, '1 año', 'assets/categorias/tecnologia_hogar/prod_tec3.png'),
  ('Consola de videojuegos 1 TB + control', 'Consola de videojuegos con 1 TB de almacenamiento, control inalámbrico y salida 4K.', 'tecnologia', 'sony', 6499, 5799, true, true, 4, '1 año', 'assets/categorias/tecnologia_hogar/prod_tec2.png'),
  ('Celular Xiaomi Redmi Note 256 GB', 'Celular con pantalla AMOLED de 6,67", 256 GB, 8 GB de RAM y cámara de 108 MP.', 'tecnologia', 'xiaomi', 2499, null, false, false, 35, '1 año', null),
  ('Celular Samsung Galaxy A 128 GB', 'Celular con pantalla Super AMOLED de 6,5", 128 GB y batería de 5000 mAh.', 'tecnologia', 'samsung', 2199, null, false, false, 28, '1 año', null),
  ('Smartwatch Xiaomi Watch', 'Smartwatch con pantalla AMOLED, GPS, monitoreo de sueño y ritmo cardíaco.', 'tecnologia', 'xiaomi', 899, null, false, false, 40, '6 meses', null),
  ('Laptop 15,6 pulgadas 16 GB / 512 GB', 'Laptop de 15,6" con 16 GB de RAM, SSD de 512 GB y teclado numérico.', 'tecnologia', 'samsung', 8999, null, false, false, 3, '1 año', null),
  ('Tablet Xiaomi Pad 128 GB', 'Tablet de 11" con 128 GB, pantalla 2,8K y cuatro parlantes.', 'tecnologia', 'xiaomi', 2299, null, false, false, 12, '1 año', null),
  -- Sonido y Audio
  ('Parlante Bluetooth JBL Boombox', 'Parlante Bluetooth portátil resistente al agua, 24 horas de batería y graves profundos.', 'sonido_audio', 'jbl', 3999, 3299, true, false, 8, '1 año', 'assets/categorias/tecnologia_hogar/prod_tec1.png'),
  ('Barra de sonido Samsung 2.1 canales 300 W', 'Barra de sonido de 2.1 canales y 300 W con subwoofer inalámbrico y Bluetooth.', 'sonido_audio', 'samsung', 2499, null, false, false, 10, '1 año', null),
  ('Audífonos inalámbricos Sony con cancelación de ruido', 'Audífonos Bluetooth over-ear con cancelación de ruido y 30 horas de batería.', 'sonido_audio', 'sony', 1999, 1699, true, true, 15, '1 año', null),
  ('Parlante karaoke JBL PartyBox', 'Parlante para fiestas con luces, entrada de micrófono para karaoke y Bluetooth.', 'sonido_audio', 'jbl', 4599, null, false, false, 5, '1 año', null),
  ('Equipo de sonido LG XBOOM 1800 W', 'Equipo de sonido de 1800 W con karaoke, Bluetooth y efectos de luces.', 'sonido_audio', 'lg', 3799, null, false, false, 4, '1 año', null),
  ('Audífonos Bluetooth JBL Tune', 'Audífonos Bluetooth on-ear livianos con 40 horas de batería.', 'sonido_audio', 'jbl', 499, null, false, false, 50, '6 meses', null),
  ('Parlante Bluetooth portátil Xiaomi', 'Parlante Bluetooth compacto resistente al agua con 13 horas de batería.', 'sonido_audio', 'xiaomi', 349, null, false, false, 2, '6 meses', null),
  -- Electrodomésticos
  ('Freidora de aire digital 5,5 L', 'Freidora de aire de 5,5 litros con panel digital y 8 programas preestablecidos.', 'electrodomesticos', 'oster', 899, 749, true, false, 20, '1 año', null),
  ('Licuadora de alta potencia 1,5 L', 'Licuadora de 1,5 litros con vaso de vidrio, 3 velocidades y función pulso.', 'electrodomesticos', 'oster', 599, null, false, false, 30, '1 año', null),
  ('Cafetera de goteo 12 tazas', 'Cafetera de goteo programable para 12 tazas con jarra de vidrio.', 'electrodomesticos', 'oster', 399, null, false, false, 14, '1 año', null),
  ('Plancha a vapor', 'Plancha a vapor con base antiadherente y sistema antigoteo.', 'electrodomesticos', 'electrolux', 249, null, false, false, 26, '6 meses', null),
  ('Aspiradora sin bolsa 2000 W', 'Aspiradora sin bolsa de 2000 W con filtro HEPA y accesorios.', 'electrodomesticos', 'electrolux', 999, null, false, false, 7, '1 año', null),
  ('Hervidor eléctrico 1,7 L', 'Hervidor eléctrico de 1,7 litros con apagado automático.', 'electrodomesticos', 'daewoo', 199, null, false, false, 45, '6 meses', null),
  ('Batidora de pedestal 5 L', 'Batidora de pedestal con bol de acero de 5 litros y 6 velocidades.', 'electrodomesticos', 'oster', 1299, null, false, false, 3, '1 año', null)
), datos as (
  select l.*, row_number() over () as n from lista l
), nuevos as (
  insert into public.productos (nombre, descripcion, categoria_id, marca_id, precio, precio_descuento,
                                mostrar_descuento, en_oferta_dia, stock, garantia, es_prueba)
  select d.nombre, d.descripcion, c.id, m.id, d.precio, d.precio_desc, d.mostrar, d.oferta, d.stock, d.garantia, true
    from datos d
    join public.categorias c on c.slug = d.cat
    join public.marcas m on m.slug = d.marca
   order by d.n
  returning id, nombre
)
insert into public.producto_fotos (producto_id, ruta, orden, es_portada, es_prueba)
select n.id, d.foto, 0, true, true
  from nuevos n join datos d on d.nombre = n.nombre
 where d.foto is not null;


-- ---------- 5. Clientes de prueba (sin cuenta real) ----------
insert into public.clientes (nombre, apellido, correo, celular, departamento, es_prueba) values
  ('María',     'Quispe',    'maria.quispe@example.com',     '70000101', 'La Paz',     true),
  ('Juan',      'Mamani',    'juan.mamani@example.com',      '70000102', 'La Paz',     true),
  ('Carla',     'Rojas',     'carla.rojas@example.com',      '70000103', 'Santa Cruz', true),
  ('Diego',     'Flores',    'diego.flores@example.com',     '70000104', 'Cochabamba', true),
  ('Ana',       'Gutiérrez', 'ana.gutierrez@example.com',    '70000105', 'La Paz',     true),
  ('Luis',      'Choque',    'luis.choque@example.com',      '70000106', 'Oruro',      true),
  ('Valeria',   'Vargas',    'valeria.vargas@example.com',   '70000107', 'Santa Cruz', true),
  ('Jorge',     'Condori',   'jorge.condori@example.com',    '70000108', 'Potosí',     true),
  ('Sofía',     'Mendoza',   'sofia.mendoza@example.com',    '70000109', 'Chuquisaca', true),
  ('Pablo',     'Arce',      'pablo.arce@example.com',       '70000110', 'Tarija',     true),
  ('Gabriela',  'Torrez',    'gabriela.torrez@example.com',  '70000111', 'La Paz',     true),
  ('Ricardo',   'Salazar',   'ricardo.salazar@example.com',  '70000112', 'Beni',       true),
  ('Camila',    'Paz',       'camila.paz@example.com',       '70000113', 'Pando',      true),
  ('Fernando',  'Limachi',   'fernando.limachi@example.com', '70000114', 'La Paz',     true),
  ('Lucía',     'Ortiz',     'lucia.ortiz@example.com',      '70000115', 'Cochabamba', true);


-- ---------- 6. Pedidos de prueba ----------
-- 60 pedidos entre el 1 de junio de 2026 y hoy: 70 % de clientes registrados y 30 % de invitados,
-- 40 % de La Paz, en los 5 estados. Los que cuentan como venta se marcan con stock ya descontado
-- (el stock de arriba ya es el "actual"). Uno queda como "reabierto desde Cancelado".
do $$
declare
  i        integer;
  v_cli    public.clientes;
  v_ped    bigint;
  v_estado text;
  v_fecha  timestamptz;
  v_dep    text;
  v_prod   public.productos;
  n_items  integer;
  r        double precision;
  invitados text[][] := array[
    ['Rosa','Huanca'],['Marco','Aliaga'],['Elena','Cruz'],['Óscar','Villca'],['Patricia','Soria'],['Hugo','Nina']];
  otros    text[] := array['Santa Cruz','Cochabamba','Oruro','Potosí','Chuquisaca','Tarija','Beni','Pando'];
  inv      integer;
begin
  perform setseed(0.42);
  for i in 1..60 loop
    -- Fecha al azar entre junio y hoy
    v_fecha := timestamptz '2026-06-01 09:00:00-04'
               + random() * (now() - timestamptz '2026-06-01 09:00:00-04');

    -- Estado: 20 % pendiente, 20 % confirmado, 17 % enviado, 30 % entregado, 13 % cancelado
    r := random();
    v_estado := case when r < 0.20 then 'pendiente' when r < 0.40 then 'confirmado'
                     when r < 0.57 then 'enviado'   when r < 0.87 then 'entregado' else 'cancelado' end;

    if random() < 0.70 then
      select * into v_cli from public.clientes where es_prueba order by random() limit 1;
      insert into public.pedidos (cliente_id, nombre, apellido, correo, celular, departamento,
                                  estado, stock_descontado, es_prueba, creado_en, actualizado_en)
      values (v_cli.id, v_cli.nombre, v_cli.apellido, v_cli.correo, v_cli.celular, v_cli.departamento,
              v_estado, v_estado in ('confirmado','enviado','entregado'), true, v_fecha, v_fecha)
      returning id into v_ped;
    else
      inv := 1 + floor(random() * 6)::integer;
      v_dep := case when random() < 0.40 then 'La Paz' else otros[1 + floor(random() * 8)::integer] end;
      insert into public.pedidos (cliente_id, nombre, apellido, correo, celular, departamento,
                                  estado, stock_descontado, es_prueba, creado_en, actualizado_en)
      values (null, invitados[inv][1], invitados[inv][2],
              lower(invitados[inv][2]) || '.invitado@example.com', '7100020' || inv, v_dep,
              v_estado, v_estado in ('confirmado','enviado','entregado'), true, v_fecha, v_fecha)
      returning id into v_ped;
    end if;

    -- De 1 a 3 productos distintos, 1 o 2 unidades cada uno
    n_items := 1 + floor(random() * 3)::integer;
    for v_prod in select * from public.productos where es_prueba order by random() limit n_items loop
      insert into public.pedido_detalle (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad)
      values (v_ped, v_prod.id, v_prod.nombre, public.precio_final(v_prod), 1 + floor(random() * 2)::integer);
    end loop;

    update public.pedidos
       set total = (select sum(subtotal) from public.pedido_detalle where pedido_id = v_ped)
     where id = v_ped;
  end loop;

  -- Un pedido confirmado que fue reabierto desde Cancelado (para ver la marca roja)
  update public.pedidos set reabierto = true
   where id = (select id from public.pedidos where es_prueba and estado = 'confirmado' order by id limit 1);
end $$;

-- Ordena los códigos HV-2026-0001… por fecha real del pedido (más antiguo = número más bajo)
with orden as (
  select id, 'HV-' || extract(year from creado_en at time zone 'America/La_Paz')::integer || '-'
         || lpad(row_number() over (order by creado_en, id)::text, 4, '0') as nuevo
    from public.pedidos where es_prueba
)
update public.pedidos p set codigo = 'TMP-' || p.id from orden o where o.id = p.id;
with orden as (
  select id, 'HV-' || extract(year from creado_en at time zone 'America/La_Paz')::integer || '-'
         || lpad(row_number() over (order by creado_en, id)::text, 4, '0') as nuevo
    from public.pedidos where es_prueba
)
update public.pedidos p set codigo = o.nuevo from orden o where o.id = p.id;

-- Resumen para confirmar que todo se cargó
select 'categorías' as tabla, count(*) from public.categorias
union all select 'marcas', count(*) from public.marcas
union all select 'productos', count(*) from public.productos
union all select 'fotos', count(*) from public.producto_fotos
union all select 'clientes', count(*) from public.clientes
union all select 'pedidos', count(*) from public.pedidos
union all select 'personal', count(*) from public.personal;
