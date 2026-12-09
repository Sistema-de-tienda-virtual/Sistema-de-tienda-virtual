# E01 — Resumen del empleado

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** EMPLEADO, REPARTIDOR o ADMINISTRADOR en el contrato Java.
- **Datos/acciones:** Conteos de tienda, stock bajo, mermas/actividad propia, entregas asignadas; enlaces a producto, movimientos y merma.
- **Endpoint/servicio:** GET /api/dashboard/employee; DashboardService.employee.
- **Tablas:** pedido, inventario, movimiento_inventario, producto, usuario.
- **Límite de datos:** El esquema no asigna preparación a personas; las entregas se limitan por id_repartidor.
- **Evidencia:** UI, endpoint y permisos implementados; prueba MVC segura pasó. Runtime bloqueado por contrato proxy/sesión.
