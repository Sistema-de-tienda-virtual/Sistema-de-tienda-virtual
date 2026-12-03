# Módulo `promociones`: Promociones por temporada

Responsable: Ivan Andrés Cortes Olaya (plan de la Fase 6, sección 4.2).

| | |
| --- | --- |
| Historias MVP | — (todo el módulo es posterior al MVP) |
| Historias posteriores | HU-014 Promociones por temporada |
| Pantallas del Figma | AD40 a AD42 |
| Tablas | `promocion`, `producto_promocion` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET|POST /api/admin/promociones`
- `PUT /api/admin/promociones/:id`

## A tener en cuenta

RN-19: un producto solo puede tener una promoción activa a la vez; no se puede expresar con UNIQUE, se valida en el backend (ver modelo-fisico.md, sección 11).

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
