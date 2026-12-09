-- Migración propuesta; NO ejecutar sin autorización y respaldo verificado.
-- Revisar primero docs/database/00-auditoria-esquema.sql y comparar SHOW CREATE TABLE.
USE floristeria_db;

ALTER TABLE pago
  MODIFY COLUMN estado ENUM('PENDIENTE','APROBADO','RECHAZADO') NOT NULL,
  ADD COLUMN referencia_pago VARCHAR(100) NULL,
  ADD COLUMN clave_idempotencia VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NULL,
  ADD COLUMN proveedor VARCHAR(80) NULL,
  ADD COLUMN observaciones VARCHAR(1000) NULL,
  ADD COLUMN respuesta_externa VARCHAR(2000) NULL,
  ADD COLUMN creado_en DATETIME NULL DEFAULT NULL,
  ADD COLUMN actualizado_en DATETIME NULL DEFAULT NULL,
  ADD UNIQUE KEY uq_pago_referencia_pago (referencia_pago),
  ADD UNIQUE KEY uq_pago_clave_idempotencia (clave_idempotencia);

-- Los índices UNIQUE permiten varios NULL en MySQL. Las filas históricas permanecen
-- intactas y no reciben referencias ni claves generadas artificialmente.
-- La reversión está en 03-revertir-migracion-pagos.sql y se detiene si hay datos nuevos.
