# Modelo de datos para responsabilidad 4.4

El backend consulta tablas existentes; sus escrituras se limitan a inventario/movimientos y pagos pendientes. No modifica pedido ni item_pedido; reportes los consultan en modo lectura. Ningún dato se escribió en esta integración.

- producto: catálogo e identificación; se une con categoría e inventario.
- categoria: nombre y estado.
- inventario: id_producto es PK/FK; stock_actual y umbral_stock_minimo. Restricción existente impide saldo negativo. No hay ID propio ni timestamps.
- movimiento_inventario: producto, usuario, pedido opcional, tipo ENTRADA/VENTA/MERMA, cantidad, fecha y motivo. CHECK exige cantidad positiva y motivo para merma; no persiste balances ni clave idempotente.
- pago: pedido, monto, método, fecha y estado. Antes de migración 03 solo permite APROBADO/RECHAZADO; PENDIENTE y nuevas columnas requieren aprobación.
- pedido: lectura para reportes/dashboard/pagos; ventas usan estado ENTREGADO y fecha_hora_entrega_real (RN-48).
- item_pedido: lectura para ranking; solo se cuentan pedidos ENTREGADO.

La auditoría SQL de metadatos está en docs/database/00-auditoria-esquema.sql. Ver migraciones antes de aplicar columnas; nada se ejecutó.
