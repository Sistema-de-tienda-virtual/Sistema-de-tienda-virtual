# Módulo `pedidos`: Checkout y gestión de pedidos

Responsable: Juan Felipe Cortes Quintero (plan de la Fase 6, sección 4.3).

| | |
| --- | --- |
| Historias MVP | HU-023 Datos del destinatario y dirección, HU-024 Fecha y franja de entrega, HU-026 Confirmar el pedido, HU-029 Historial de mis pedidos, HU-030 Detalle y estado de un pedido, HU-032 Ver todos los pedidos, HU-033 Cambiar el estado, HU-034 Asignar repartidor |
| Historias posteriores | HU-025 Mensaje de dedicatoria, HU-031 Cancelar un pedido no despachado |
| Pantallas del Figma | R05 a R07 o C06 a C09; AD11 a AD18; AD70 |
| Tablas | `pedido`, `item_pedido`, `direccion_entrega`, `zona`, `franja_horaria` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET /api/zonas`
- `GET /api/franjas`
- `POST /api/pedidos`
- `GET /api/pedidos/mios`
- `GET /api/pedidos/:id`
- `GET /api/admin/pedidos`
- `PUT /api/admin/pedidos/:id/estado`
- `PUT /api/admin/pedidos/:id/repartidor`

## A tener en cuenta

El estado solo avanza CONFIRMADO → EN_PREPARACION → EN_CAMINO → ENTREGADO (AD16). Solo se asigna un repartidor activo (AD15); la lista sale de los usuarios activos con rol REPARTIDOR (`GET /api/admin/usuarios?rol=REPARTIDOR&estado=ACTIVO` del módulo usuarios). Confirmar el pedido se hace en una sola transacción con `transaccion()` de `config/db.js`, usando las funciones internas de inventario y pagos (sección 6 del plan).

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
