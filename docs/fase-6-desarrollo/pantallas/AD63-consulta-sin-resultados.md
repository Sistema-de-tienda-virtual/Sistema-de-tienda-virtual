# AD63 — Consulta sin resultados

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** ADMINISTRADOR.
- **Objetivo:** Mostrar cero resultados como estado normal, con explicación y posibilidad de cambiar periodo.
- **Endpoint/servicio:** Respuesta vacía de /api/reportes/ventas; ReportesService.
- **Componente:** SalesReport.tsx y EmptyState.tsx.
- **Evidencia:** Estado vacío implementado; runtime no verificado por el bloqueo de proxy/sesión.
