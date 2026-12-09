# E07 — Confirmación de merma

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** EMPLEADO/ADMINISTRADOR con permiso de merma.
- **Datos/acciones:** Movimiento, fecha, actor, producto, cantidad, motivo y balances de la operación; registrar otra merma o consultar historial.
- **Endpoint/servicio:** POST /api/inventario/{idProducto}/mermas; InventarioService.
- **Estados:** Cantidad positiva, motivo requerido, stock suficiente; confirmación solo tras respuesta exitosa.
- **Evidencia:** UI y permiso MVC implementados; MySQL write test no ejecutado. No hay idempotencia persistida.
