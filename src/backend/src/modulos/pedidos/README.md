# Módulo `pedidos`: Checkout y gestión de pedidos

Responsable: Juan Felipe Cortes Quintero (plan de la Fase 6, sección 4.3).

| | |
| --- | --- |
| Historias MVP | HU-023 Datos del destinatario y dirección, HU-024 Fecha y franja de entrega, HU-026 Confirmar el pedido, HU-029 Historial de mis pedidos, HU-030 Detalle y estado de un pedido, HU-032 Ver todos los pedidos, HU-033 Cambiar el estado, HU-034 Asignar repartidor |
| Historias posteriores | HU-025 Mensaje de dedicatoria, HU-031 Cancelar un pedido no despachado |
| Pantallas del Figma | R05 a R07 o C06 a C09; AD11 a AD18; AD70 |
| Tablas | `pedido`, `item_pedido`, `direccion_entrega`, `zona`, `franja_horaria` |

## Rutas implementadas

Exigen sesión con rol CLIENTE.

| Método y ruta | Pantalla | Qué hace |
| --- | --- | --- |
| `GET /api/pedidos/mios` | R07 / C08 | Pedidos de la cuenta, del más reciente al más antiguo; mismos campos que el listado del administrador (HU-029) |
| `GET /api/pedidos/:id` | R07 / C09 | Detalle de un pedido propio con `items`; 403 `SIN_PERMISO` si es de otra cuenta y 404 si no existe (HU-030) |
| `GET /api/zonas` | R05 / C06 | Zonas `ACTIVA` con cobertura, ordenadas por nombre: `[{ id, nombre }]` (HU-023, RN-23) |
| `GET /api/franjas?fecha=AAAA-MM-DD` | R05 / C06 | Franjas `ACTIVA` de esa fecha: `[{ id, horaInicio, horaFin, cupoMaximo, ocupados, disponibles, disponible, motivo }]` (HU-024) |

En `GET /api/franjas`:

- La fecha es obligatoria, debe existir y no puede ser anterior a hoy; si no, responde 400 `VALIDACION`
  con el detalle en el campo `fecha` (RN-G1, HU-024 CA-2).
- `ocupados` cuenta los pedidos de esa franja y esa fecha que no están `CANCELADO` (RN-24).
- `motivo` es `SIN_CUPO` si la franja se llenó (HU-024 CA-3) o `HORA_PASADA` si la fecha es hoy y la
  franja ya empezó (RN-G1). Con `motivo` nulo, `disponible` es `true`.
- La hora de referencia es la del servidor de la API.
- Todavía no hay tablas para días de operación ni para fechas de alta demanda (RN-25, AD70), así que
  esas reglas no se aplican.

La lógica de disponibilidad está en `franjas.js`, sin base de datos, y se prueba en
`pruebas/unitarias/pedidos.test.js`.

### Gestión del administrador

Exigen sesión con rol ADMINISTRADOR.

| Método y ruta | Pantalla | Qué hace |
| --- | --- | --- |
| `GET /api/admin/pedidos?estado=&fecha=&busqueda=` | AD11 | Todos los pedidos, del más reciente al más antiguo (HU-032). `estado` es uno del ciclo, `fecha` es la de entrega (admite fechas pasadas) y `busqueda` acepta el código (`AR-1052`, `#1052`, `1052`) o parte del nombre del cliente o del destinatario |
| `GET /api/admin/pedidos/:id` | AD12 | El mismo pedido con `telefonoDestinatario`, `items: [{ idProducto, nombre, cantidad, precioUnitario, subtotal }]` e `historial: [{ estadoAnterior, estadoNuevo, motivo, fechaHora, usuario }]`; 404 si no existe |
| `PUT /api/admin/pedidos/:id/estado` | AD13, AD16–AD18 | `{ estado, motivo? }`: cambia el estado según el ciclo y devuelve el detalle actualizado (HU-033) |
| `PUT /api/admin/pedidos/:id/repartidor` | AD14, AD15 | `{ idRepartidor }`: asigna o cambia el repartidor y devuelve el detalle (HU-034) |

Reglas del cambio de estado (`estados.js`, RN-29):

- Avanza un paso a la vez: Confirmado → En preparación → En camino → Entregado. Saltos y retrocesos
  responden 422 `REGLA_NEGOCIO` con el motivo (AD16).
- En camino también puede pasar a No entregado; desde ahí se reprograma (vuelve a En preparación) o
  se cancela (HU-036 CA-4).
- Se cancela desde Confirmado, En preparación o No entregado (HU-033 CA-3, AD17); Entregado y
  Cancelado son finales (CA-4).
- Cancelar y No entregado exigen `motivo` (400 `VALIDACION` en `motivo`; `ck_historial_motivo`).
- No pasa a En camino sin repartidor asignado (AD15).
- Al marcar Entregado guarda `fecha_hora_entrega_real` (RF-036, `ck_pedido_entrega_real`).
- Cada cambio queda en `historial_estado_pedido` con quién, cuándo y el motivo (HU-033 CA-1). Lo hace
  `registrarCambioEstado()`, que reutiliza el módulo entregas.
- Al cancelar se llama a `devolverStock()` de inventario: devuelve las cantidades de los movimientos
  VENTA del pedido con una ENTRADA que lleva el código del pedido en el motivo (RN-23).
- Todo ocurre en una sola `transaccion()` con el pedido bloqueado con `SELECT ... FOR UPDATE`.

Pendiente: reprogramar no cambia la fecha ni la franja de entrega; si hace falta, se agregará en otra iteración.

Reglas de la asignación (HU-034, RN-25):

- Solo con el pedido En preparación. Confirmado responde 422 «El pedido debe estar en preparación
  antes de asignar repartidor» (CA-3); En camino, Entregado o Cancelado ya no cambian de repartidor.
- Solo a una cuenta `ACTIVO` con rol REPARTIDOR; si no, 400 `VALIDACION` en el campo `idRepartidor`.
- Reasignar reemplaza al anterior (CA-2). La lista para elegir sale de
  `GET /api/admin/usuarios?rol=REPARTIDOR&estado=ACTIVO` (módulo usuarios); si está vacía, el panel
  muestra «No hay repartidores disponibles» (CA-4, AD15).
- No hay notificaciones en el sistema, así que el aviso del cambio (CA-2) es el mensaje del panel.

### Configuración de entregas (AD70)

Exigen sesión con rol ADMINISTRADOR. Soporte de HU-023 y HU-024.

| Método y ruta | Qué hace |
| --- | --- |
| `GET /api/admin/zonas` | Todas las zonas: `[{ id, nombre, estado, pedidosPendientes }]` |
| `POST /api/admin/zonas` | `{ nombre }`: crea una zona `ACTIVA` (201) |
| `PUT /api/admin/zonas/:id` | `{ nombre, estado }`: renombra, activa o desactiva |
| `GET /api/admin/franjas` | Todas las franjas: `[{ id, horaInicio, horaFin, cupoMaximo, estado, pedidosPendientes }]` |
| `POST /api/admin/franjas` | `{ horaInicio, horaFin, cupoMaximo }` (`HH:MM`): crea una franja `ACTIVA` (201) |
| `PUT /api/admin/franjas/:id` | `{ horaInicio, horaFin, cupoMaximo, estado }` |

Reglas:

- No se borran: `zona` y `franja_horaria` tienen pedidos con FK `RESTRICT`, así que se desactivan.
  Lo inactivo deja de salir en `GET /api/zonas` y `GET /api/franjas` (checkout), y los pedidos que
  ya lo usan se entregan igual. `pedidosPendientes` cuenta los de hoy en adelante sin entregar ni cancelar.
- Zona con nombre repetido (sin distinguir mayúsculas ni tildes) → 409 `CONFLICTO` en `nombre` (RN-23).
- Franja: fin posterior a inicio y cupo de 1 a 500 (RN-24). Una franja activa no se puede cruzar
  con otra activa, y las mismas horas no se repiten aunque la otra esté inactiva → 409 en `horaInicio`.
- Bajar el cupo no toca pedidos confirmados: solo limita los nuevos.
- Pendiente: fechas de alta demanda con cupos distintos (RN-25) y días de operación (RF-024) no tienen
  tabla; se propondrán en otro script de base de datos.

Cada pedido trae `codigo` (`AR-0001`), `cliente` y `correoCliente` (la cuenta), `comprador` y
`destinatario` (RN-G2), `fechaEntrega`, `horaInicio`, `horaFin`, `repartidor` (o `null`), `total`,
`estado`, `dedicatoria`, `fechaHoraEntregaReal` y `entrega: { direccion, barrio, ciudad, referencia, zona }`.
El precio de cada ítem es el congelado al confirmar (RN-13).

## Rutas propuestas

Se confirman en el acuerdo de contratos. Todas cuelgan de `/api`.

- `POST /api/pedidos`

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
