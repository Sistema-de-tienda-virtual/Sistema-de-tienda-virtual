-- Propuesta no ejecutada. Las filas históricas no contienen saldos ni clave de
-- operación; mantener NULL evita fabricar trazabilidad histórica.
USE floristeria_db;
ALTER TABLE movimiento_inventario
  ADD COLUMN saldo_anterior INT NULL,
  ADD COLUMN saldo_posterior INT NULL,
  ADD COLUMN observaciones VARCHAR(1000) NULL,
  ADD COLUMN referencia_operacion VARCHAR(100) NULL,
  ADD COLUMN clave_idempotencia VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NULL,
  ADD UNIQUE KEY uq_movimiento_clave_idempotencia (clave_idempotencia);
-- MySQL permite multiples NULL en este indice, por lo que las filas historicas
-- conservan compatibilidad. El backend debe aceptar claves ASCII de hasta 100
-- caracteres, comparar los datos originales al reintentar y rechazar una clave
-- reutilizada con otro producto/actor/tipo/cantidad. Nunca hacer backfill.
-- Toda mutacion futura conserva la transaccion y el bloqueo pesimista de stock.
