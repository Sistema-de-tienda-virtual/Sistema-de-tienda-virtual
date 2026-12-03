# Módulo `catalogo`: Catálogo público y búsqueda

Responsable: Ivan Andrés Cortes Olaya (plan de la Fase 6, sección 4.2).

| | |
| --- | --- |
| Historias MVP | HU-007 Ver listado de productos, HU-008 Ver detalle de un producto, HU-015 Buscar por nombre, HU-016 Filtrar por categoría u ocasión |
| Historias posteriores | HU-017 Filtrar por rango de precio, HU-018 Paginación |
| Pantallas del Figma | V01, V02, V03; R01 a R03 o C01 a C03 |
| Tablas | lectura de `producto`, `categoria`, `ocasion`, `producto_ocasion` e `inventario` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET /api/productos?busqueda=&categoria=&ocasion=&precioMin=&precioMax=&pagina=`
- `GET /api/productos/:id`

## A tener en cuenta

Solo se muestran productos con estado ACTIVO (RN-07). La búsqueda no distingue mayúsculas ni tildes: lo resuelve la collation `utf8mb4_0900_ai_ci`, basta con `LIKE`. El stock se lee de `inventario`, no se calcula.

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
