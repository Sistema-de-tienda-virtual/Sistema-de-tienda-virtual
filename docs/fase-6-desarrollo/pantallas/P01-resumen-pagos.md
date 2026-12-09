# P01 — Resumen de pagos

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** ADMINISTRADOR.
- **Objetivo:** Consultar transacciones persistidas y distinguir PENDIENTE, APROBADO y RECHAZADO.
- **Endpoint/servicio:** GET /api/pagos/resumen; PagosService. Backend también tiene POST /api/pagos/pendientes.
- **Frontend:** Conteos y etiquetas para los tres estados; monto aprobado suma solo APROBADO.
- **Estado:** Resumen implementado. No hay formulario para crear pago; el POST requiere migración 03 no ejecutada. No hay simulador ni aprobación automática. Runtime bloqueado por proxy/sesión.
