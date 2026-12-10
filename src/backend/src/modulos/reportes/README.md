# Módulo `reportes`: Reportes y resumen del administrador

Responsable: Jorge Steven Gutierrez Fierro (plan de la Fase 6, sección 4.4).

| | |
| --- | --- |
| Historias MVP | — |
| Historias posteriores | HU-041 Reporte de ventas, HU-042 Productos más vendidos, HU-043 Pedidos por estado |
| Pantallas del Figma | AD10; AD60 a AD63 |
| Tablas | lectura de `pedido`, `item_pedido`, `producto` |

## Rutas

Todas cuelgan de `/api`. Los periodos usan `desde` y `hasta` (AAAA-MM-DD), con un máximo de dos años.

| Ruta | Roles | Para qué |
| --- | --- | --- |
| `GET /reportes/ventas?desde&hasta` | Administrador | HU-041: total vendido y desglose por semana. |
| `GET /reportes/productos-mas-vendidos?desde&hasta&limite` | Administrador | HU-042: ranking por unidades (límite de 1 a 100). |
| `GET /reportes/pedidos-por-estado?desde&hasta` | Administrador | HU-043: pedidos creados en el periodo por estado. |
| `GET /dashboard/admin` | Administrador | Resumen AD10: ventas de hoy, pedidos por estado, stock bajo, pedidos y movimientos recientes. |
| `GET /dashboard/employee` | Administrador, Empleado, Repartidor | Resumen E01 de quien consulta. |

## A tener en cuenta

Los reportes de ventas y el ranking solo cuentan pedidos ENTREGADOS (RN-48). `docs/fase-4-base-de-datos/scripts/03-consultas.sql` sirve como punto de partida.

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
