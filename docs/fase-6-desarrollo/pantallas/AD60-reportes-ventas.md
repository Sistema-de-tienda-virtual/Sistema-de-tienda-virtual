# AD60 — Reportes de ventas

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** ADMINISTRADOR.
- **Datos/acciones:** Periodo, monto vendido, pedidos entregados, serie semanal, ranking y conteo de estados.
- **Endpoint/servicio:** GET /api/reportes/ventas, /productos-mas-vendidos, /pedidos-por-estado; ReportesService.
- **Regla:** RN-48: solo pedido ENTREGADO por fecha real de entrega se cuenta como venta. Conteo por estado es operativo y separado.
- **Estados:** Validación de periodo, carga, error y vacío en UI.
- **Evidencia:** Consultas/repositorio y componentes implementados; backend compile/tests seguros pasaron. MySQL runtime pendiente por proxy/sesión.
