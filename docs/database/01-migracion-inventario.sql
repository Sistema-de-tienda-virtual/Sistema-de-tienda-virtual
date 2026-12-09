-- Propuesta no ejecutada. Requiere revisión del modelo y backup verificado.
-- La tabla actual es 1:1 con producto (id_producto PK/FK) y ya valida stock >= 0.
-- Stock máximo carece de regla de negocio confirmada. No se agrega.
-- Fechas de alta no se rellenan artificialmente para filas existentes.
USE floristeria_db;
ALTER TABLE inventario
  ADD COLUMN creado_en DATETIME NULL DEFAULT NULL,
  ADD COLUMN actualizado_en DATETIME NULL DEFAULT NULL;
-- Aplicación: escribir ambos campos en altas/cambios futuros; backfill histórico
-- solo con una fuente confiable. Rollback requiere conservar respaldo antes de
-- retirar columnas; DDL MySQL no ofrece rollback transaccional general.
