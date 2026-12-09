# AD10 — Dashboard administrativo

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Descripción:** Resumen de ventas entregadas, pedidos y existencias.
- **Rol:** ADMINISTRADOR.
- **Datos/acciones:** Ventas del día, pedidos, alertas, pedidos recientes; navegación a inventario/reportes.
- **Endpoint/servicio:** GET /api/dashboard/admin; DashboardService.admin.
- **Tablas:** pedido, inventario, movimiento_inventario, producto.
- **Estados:** Loading, vacío y error implementados en la vista.
- **Evidencia:** Código de ruta y servicio; backend test-compile y pruebas unitarias/MVC seguras pasaron. Runtime MySQL/proxy pendiente.
