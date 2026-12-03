# Módulo `carrito`: Carrito de compras

Responsable: Ivan Andrés Cortes Olaya (plan de la Fase 6, sección 4.2).

| | |
| --- | --- |
| Historias MVP | HU-019 Agregar al carrito, HU-020 Modificar cantidad, HU-021 Eliminar un ítem, HU-022 Ver el total del carrito |
| Historias posteriores | — |
| Pantallas del Figma | V06; R04 o C04 y C05 |
| Tablas | `carrito`, `item_carrito`; lectura de `producto` e `inventario` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET /api/carrito`
- `POST /api/carrito/items`
- `PUT /api/carrito/items/:id`
- `DELETE /api/carrito/items/:id`

## A tener en cuenta

Requiere sesión con rol CLIENTE (`autenticar` + `requerirRol(ROLES.CLIENTE)`). La cantidad es entera, mínimo 1 (RN-11), y no puede superar el stock disponible (RN-10). Agregar no descuenta stock (RN-12).

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
