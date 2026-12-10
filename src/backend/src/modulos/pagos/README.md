# Módulo `pagos`: Pago simulado

Responsable: Jorge Steven Gutierrez Fierro (plan de la Fase 6, sección 4.4).

| | |
| --- | --- |
| Historias MVP | — |
| Historias posteriores | HU-027 Elegir el método de pago, HU-028 Registrar la transacción |
| Pantallas del Figma | P01 a P05; AD71, AD72 |
| Tablas | `pago`; lectura de `pedido` |

## Rutas

Todas cuelgan de `/api` y son solo del administrador.

| Ruta | Para qué |
| --- | --- |
| `GET /pagos/resumen?desde&hasta` | Totales del periodo por estado, monto aprobado y los cinco pagos más recientes. |
| `GET /pagos?q&estado&desde&hasta&page&size` | Historial. `q` es el número del pago o del pedido. |
| `GET /pagos/:id` | Detalle de un pago. |

Función interna: `registrarPago` (checkout). El pago simulado se registra APROBADO dentro de la transacción del pedido.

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
