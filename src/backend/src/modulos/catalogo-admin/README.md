# Módulo `catalogo-admin`: Catálogo administrativo: productos, categorías y ocasiones

Responsable: Román Alberto Bolaños Cerquera (plan de la Fase 6, sección 4.1).

| | |
| --- | --- |
| Historias MVP | HU-009 Crear producto, HU-010 Editar producto |
| Historias posteriores | HU-011 Desactivar producto, HU-012 Gestionar categorías y ocasiones |
| Pantallas del Figma | AD20 a AD28 |
| Tablas | `producto`, `categoria`, `ocasion`, `producto_ocasion` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET|POST /api/admin/productos`
- `GET|POST /api/admin/categorias`
- `GET|POST /api/admin/ocasiones`

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
