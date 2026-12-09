-- Propuesta no ejecutada. Confirmar índices equivalentes en information_schema
-- antes de aplicar; los índices duplicados consumen espacio y encarecen escritura.
USE floristeria_db;
ALTER TABLE pedido ADD INDEX ix_pedido_estado_entrega (estado, fecha_hora_entrega_real);
ALTER TABLE pago ADD INDEX ix_pago_estado_fecha (estado, fecha_hora);
-- La tabla de movimientos ya posee índices por producto+fecha y tipo+fecha.
-- No se agregan duplicados. Índices propuestos para reportes de RN-48 y resumen.
