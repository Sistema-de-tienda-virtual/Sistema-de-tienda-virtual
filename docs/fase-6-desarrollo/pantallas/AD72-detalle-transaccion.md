# AD72 — Detalle de transacción

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** ADMINISTRADOR.
- **Datos:** ID interno, pedido, estado, monto, método y fecha disponibles en el modelo.
- **Endpoint/servicio:** GET /api/pagos/{idPago}; PagosService.
- **Componente:** PaymentDetail.tsx.
- **Evidencia:** Pantalla y endpoint implementados; runtime de datos pendiente de proxy/sesión. La UI declara los campos ausentes del modelo.
