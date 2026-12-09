# Módulo `entregas`: Entregas del repartidor

Responsable: Juan Felipe Cortes Quintero (plan de la Fase 6, sección 4.3).

| | |
| --- | --- |
| Historias MVP | HU-035 Pedidos asignados al repartidor, HU-036 Actualizar el estado de la entrega |
| Historias posteriores | — |
| Pantallas del Figma | D01 a D04 |
| Tablas | lectura y actualización de `pedido`; `direccion_entrega` |

## Rutas implementadas

Exigen sesión con rol REPARTIDOR y solo ven o cambian pedidos con `id_repartidor` igual al de la
sesión (RN-26). Un pedido de otro repartidor responde 404, igual que uno inexistente.

| Método y ruta | Pantalla | Qué hace |
| --- | --- | --- |
| `GET /api/repartidor/entregas?vista=activas` | D01, D02 | En preparación y En camino, por fecha y franja de entrega (HU-035) |
| `GET /api/repartidor/entregas?vista=historial` | D01, D04 | Entregadas y No entregadas, de la más reciente a la más antigua |
| `GET /api/repartidor/entregas/:id` | D03 | Detalle con `items: [{ nombre, cantidad }]` |
| `PUT /api/repartidor/entregas/:id/estado` | D03 | `{ estado: 'EN_CAMINO' \| 'ENTREGADO' \| 'NO_ENTREGADO', motivo? }`; devuelve el detalle (HU-036) |

Cada entrega trae `codigo`, `estado`, `destinatario`, `dedicatoria`, `fechaEntrega`, `horaInicio`,
`horaFin`, `fechaHoraEntregaReal` y `entrega: { direccion, barrio, ciudad, referencia, zona }`. No
incluye datos de la cuenta del cliente.

## A tener en cuenta

- El cambio de estado usa las mismas reglas del ciclo que el administrador
  (`modulos/pedidos/estados.js`, RN-29): un salto responde 422 `REGLA_NEGOCIO`.
- Al marcar Entregado se guarda `fecha_hora_entrega_real` (RN-27, CHECK `ck_pedido_entrega_real`).
- El pedido se bloquea con `SELECT ... FOR UPDATE` dentro de `transaccion()`.
- Desde En camino el repartidor puede marcar No entregado con `motivo` obligatorio (HU-036 CA-4,
  script 05). El administrador lo reprograma o lo cancela desde el detalle del pedido.
- Cada cambio queda en `historial_estado_pedido` con el repartidor como autor: se usa
  `registrarCambioEstado()` del módulo pedidos, el mismo que usa el administrador.
- E02 (pedidos en preparación del empleado) es del módulo `pedidos`.

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
