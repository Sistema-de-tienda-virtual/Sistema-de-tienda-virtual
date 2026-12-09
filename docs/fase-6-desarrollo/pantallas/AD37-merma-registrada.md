# AD37 — Merma registrada

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** ADMINISTRADOR/EMPLEADO con permiso de merma.
- **Objetivo/datos:** Confirmar movimiento, fecha, motivo, cantidad, actor y balances devueltos.
- **Endpoint/servicio:** POST /api/inventario/{id}/mermas; InventarioService. Historial opcional por GET movimientos.
- **Estados:** Confirma solo tras respuesta exitosa; errores de stock/autorización se muestran.
- **Evidencia:** UI y permisos implementados; tests MVC seguros pasaron. No se ejecutó escritura de MySQL; balances no se persisten en histórico.
