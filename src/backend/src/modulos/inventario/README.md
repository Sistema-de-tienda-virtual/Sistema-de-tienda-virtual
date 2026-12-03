# Módulo `inventario`: Inventario: existencias, entradas, movimientos y merma

Responsable: Jorge Steven Gutierrez Fierro (plan de la Fase 6, sección 4.4).

| | |
| --- | --- |
| Historias MVP | HU-037 Registrar el stock de un producto, HU-038 Descontar stock al confirmar un pedido, HU-040 Registrar merma |
| Historias posteriores | HU-039 Alertas de stock bajo |
| Pantallas del Figma | E01, E03 a E07; AD30 a AD37 |
| Tablas | `inventario`, `movimiento_inventario` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET /api/admin/inventario`
- `POST /api/admin/inventario/entradas`
- `POST /api/inventario/mermas`
- `GET /api/inventario/movimientos`

## A tener en cuenta

El stock nunca queda negativo y nunca se edita directamente: todo cambio pasa por `movimiento_inventario` (RN-15). Este módulo entrega la función interna `descontarStock` (ver `servicio.js`) que usa el checkout.

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
