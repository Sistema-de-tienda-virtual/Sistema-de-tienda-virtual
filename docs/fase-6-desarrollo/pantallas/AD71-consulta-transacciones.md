# AD71 — Consulta de transacciones

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** ADMINISTRADOR.
- **Datos/acciones:** Buscar por IDs de pago/pedido, filtrar estado/fechas, abrir AD72.
- **Endpoints/servicio:** GET /api/pagos y /api/pagos/resumen; PagosService.
- **Tablas:** pago, pedido.
- **Estados:** Filtros, carga, vacío y error implementados.
- **Evidencia:** UI y endpoint implementados. Runtime de datos pendiente de proxy/sesión; no existe referencia externa en el esquema, por eso la búsqueda usa IDs internos.
