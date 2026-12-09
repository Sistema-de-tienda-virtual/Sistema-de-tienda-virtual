# E03 — Detalle de producto

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** EMPLEADO/ADMINISTRADOR con permiso de lectura.
- **Datos:** nombre, categoría, ID, descripción, precio, estado, ingreso, vida útil estimada, stock y umbral.
- **Endpoint/servicio:** GET /api/inventario/{idProducto}; InventarioService.
- **Límite:** No existen imagen ni fecha de vencimiento persistidas; vida útil estimada no se presenta como vencimiento calculado.
- **Evidencia:** Componente y API implementados; runtime pendiente de proxy/sesión.
