# Contrato API de responsabilidad 4.4

El backend Java local usa `/api` en `localhost:8080`. **La aplicación principal todavía no enruta estas solicitudes a Java:** `src/frontend/vite.config.ts` envía hoy todo `/api` al backend Node en `localhost:3000`. El frontend autentica con Bearer token en `/api/auth/login`; Java expone sesión por cookie en `/api/auth/session`. El contrato de despliegue y sesión requiere acuerdo antes de declarar integración de extremo a extremo. No se modificaron el proxy ni el flujo de autenticación de `main`.

## Sesión y permisos del backend Java

- `POST /api/auth/session` abre una sesión HTTP; `GET /api/auth/session` consulta estado; `POST /api/auth/logout` cierra sesión.
- Reportes, pagos y dashboard administrativo requieren `ADMINISTRADOR`. Dashboard de empleado admite `EMPLEADO`, `REPARTIDOR` y `ADMINISTRADOR`.
- Lectura de inventario: ADMINISTRADOR/EMPLEADO; entradas: ADMINISTRADOR; mermas: ADMINISTRADOR/EMPLEADO.
- Sin sesión: 401; permiso insuficiente: 403. El actor procede de la sesión, no del body.

## Inventario

| Método/ruta | Contrato | Resultado |
|---|---|---|
| `GET /api/inventario` | page (0), size (20; 1..100), q opcional, stock=ALL/AVAILABLE/LOW/EMPTY | Página filtrada |
| `GET /api/inventario/{idProducto}` | ID positivo | Detalle o 404 |
| `GET /api/inventario/{idProducto}/movimientos` | tipo y paginación opcionales | Historial; no hay saldos históricos |
| `POST /api/inventario/{idProducto}/entradas` | cantidad positiva, motivo opcional | 201; stock y movimiento transaccionales |
| `POST /api/inventario/{idProducto}/mermas` | cantidad positiva y motivo requerido | 201; 409 si el stock es insuficiente |

`InventarioService.descontarParaPedido(...)` está disponible para un servicio llamador dentro de su transacción de confirmación. No se modificó ni integró checkout Node.

## Dashboards

- `GET /api/dashboard/admin`: ventas entregadas de hoy, pedidos por estado, stock bajo y actividad reciente.
- `GET /api/dashboard/employee`: conteos de tienda, actividad de la sesión y entregas asignadas. El esquema no asigna tareas de preparación.

## Pagos

- `GET /api/pagos/resumen?desde=&hasta=`
- `GET /api/pagos?page=&size=&pedidoId=&pagoId=&q=&estado=&desde=&hasta=`
- `GET /api/pagos/{idPago}`
- `POST /api/pagos/pendientes` crea solo PENDIENTE, toma el monto del pedido y requiere la migración 03.

El backend reconoce PENDIENTE, APROBADO y RECHAZADO; el monto aprobado suma solo filas APROBADO. La migración sigue pendiente y no existe formulario de creación de pago en la UI. No hay simulador ni aprobación automática.

## Reportes

Ventas y ranking consultan únicamente pedidos ENTREGADO por fecha real de entrega (RN-48). Pedidos por estado es conteo operativo por fecha de creación, separado de ventas. Ver [modelo de datos](MODELO-DATOS.md) y [migraciones](MIGRACIONES-MYSQL.md).
