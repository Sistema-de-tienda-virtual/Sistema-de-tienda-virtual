# Módulo `entregas`: Entregas del repartidor

Responsable: Juan Felipe Cortes Quintero (plan de la Fase 6, sección 4.3).

| | |
| --- | --- |
| Historias MVP | HU-035 Pedidos asignados al repartidor, HU-036 Actualizar el estado de la entrega |
| Historias posteriores | — |
| Pantallas del Figma | E02; D01 a D04 |
| Tablas | lectura y actualización de `pedido`; `direccion_entrega` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET /api/repartidor/entregas`
- `GET /api/repartidor/entregas/:id`
- `PUT /api/repartidor/entregas/:id/estado`

## A tener en cuenta

Requiere rol REPARTIDOR. Al marcar ENTREGADO se guarda `fecha_hora_entrega_real` (CHECK `ck_pedido_entrega_real`).

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
