# Módulo `pagos`: Pago simulado

Responsable: Jorge Steven Gutierrez Fierro (plan de la Fase 6, sección 4.4).

| | |
| --- | --- |
| Historias MVP | — |
| Historias posteriores | HU-027 Elegir el método de pago, HU-028 Registrar la transacción |
| Pantallas del Figma | P01 a P05; AD71, AD72 |
| Tablas | `pago`; lectura de `pedido` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET /api/admin/pagos`
- `GET /api/admin/pagos/:id`

## A tener en cuenta

Entrega la función interna `registrarPago` (ver `servicio.js`) que usa el checkout dentro de su transacción.

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
