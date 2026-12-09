# Mapa API — responsabilidad 4.4

El backend Java expone `/api` en `localhost:8080`. Vite envía actualmente todo `/api` al backend Node en `localhost:3000`; este mapa describe endpoints Java, no una integración runtime ya conectada. Java usa cookie y el frontend principal Bearer token. Proxy y autenticación compartidos no se alteraron.

| Endpoint | Uso | Autorización |
|---|---|---|
| GET /api/inventario | Consulta paginada/filtros | ADMINISTRADOR o EMPLEADO |
| GET /api/inventario/{idProducto} | Detalle | ADMINISTRADOR o EMPLEADO |
| GET /api/inventario/{idProducto}/movimientos | Historial | ADMINISTRADOR o EMPLEADO |
| POST /api/inventario/{idProducto}/entradas | Entrada | ADMINISTRADOR |
| POST /api/inventario/{idProducto}/mermas | Merma | ADMINISTRADOR o EMPLEADO |
| GET /api/dashboard/admin | Resumen administrativo | ADMINISTRADOR |
| GET /api/dashboard/employee | Resumen operativo | EMPLEADO, REPARTIDOR o ADMINISTRADOR |
| GET /api/pagos/resumen | Estados y monto aprobado | ADMINISTRADOR |
| GET /api/pagos | Historial | ADMINISTRADOR |
| GET /api/pagos/{idPago} | Detalle | ADMINISTRADOR |
| POST /api/pagos/pendientes | Crear solo PENDIENTE | ADMINISTRADOR; migración 03 pendiente |
| GET /api/reportes/ventas | Ventas ENTREGADO, RN-48 | ADMINISTRADOR |
| GET /api/reportes/productos-mas-vendidos | Ranking ENTREGADO, RN-48 | ADMINISTRADOR |
| GET /api/reportes/pedidos-por-estado | Conteo operativo | ADMINISTRADOR |

Las rutas frontend de main enlazan inventario, pagos, reportes y vistas de empleado. Conectarlas a estos endpoints requiere acuerdo de proxy/sesión.
