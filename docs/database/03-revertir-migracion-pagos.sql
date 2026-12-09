-- Reversión condicionada de 03-migracion-pagos.sql; NO ejecutar sin autorización.
-- Se detiene si hay pagos pendientes o valores guardados en columnas nuevas.
USE floristeria_db;

DROP PROCEDURE IF EXISTS guard_03_revertir_pagos;
DELIMITER $$
CREATE PROCEDURE guard_03_revertir_pagos()
BEGIN
  IF EXISTS (SELECT 1 FROM pago WHERE estado = 'PENDIENTE' LIMIT 1) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Reversión cancelada: existen pagos PENDIENTE.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pago
    WHERE referencia_pago IS NOT NULL
       OR clave_idempotencia IS NOT NULL
       OR proveedor IS NOT NULL
       OR observaciones IS NOT NULL
       OR respuesta_externa IS NOT NULL
       OR creado_en IS NOT NULL
       OR actualizado_en IS NOT NULL
    LIMIT 1
  ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Reversión cancelada: hay datos nuevos en columnas de pago.';
  END IF;
END$$
DELIMITER ;

CALL guard_03_revertir_pagos();
DROP PROCEDURE guard_03_revertir_pagos;

ALTER TABLE pago
  DROP INDEX uq_pago_referencia_pago,
  DROP INDEX uq_pago_clave_idempotencia,
  DROP COLUMN referencia_pago,
  DROP COLUMN clave_idempotencia,
  DROP COLUMN proveedor,
  DROP COLUMN observaciones,
  DROP COLUMN respuesta_externa,
  DROP COLUMN creado_en,
  DROP COLUMN actualizado_en,
  MODIFY COLUMN estado ENUM('APROBADO','RECHAZADO') NOT NULL;
