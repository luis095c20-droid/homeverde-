# Base de datos de Home Verde (Supabase)

Scripts para crear la base de datos aprobada: 11 tablas, permisos por rol, reglas automáticas, 4 carpetas de archivos y datos de prueba.

## Orden de ejecución

Supabase → **SQL Editor** → **New query** → pegar el archivo completo → **Run**. Uno por uno, en este orden:

| Archivo | Qué hace | Cuándo |
|---|---|---|
| `01_estructura.sql` | Tablas, reglas automáticas (stock, códigos, límites, historial) y funciones de la tienda | Una sola vez |
| `02_seguridad.sql` | Permisos por rol (RLS) y carpetas de Storage | Una sola vez, después del 01 |
| `03_datos_prueba.sql` | 5 categorías, 15 marcas, configuración, primer administrador y datos de prueba | Una sola vez, después del 02 |
| `04_borrar_datos_prueba.sql` | Borra productos, clientes, pedidos e historial de prueba | **Solo antes del lanzamiento real** |

## Datos que no son secretos

- Project URL: `https://cpntlauasawazttjajky.supabase.co`
- Publishable key: va en el código de la página (es pública; la seguridad la dan las políticas RLS).

**Nunca** subir a GitHub la contraseña de la base de datos ni la clave `secret` / `service_role`.
