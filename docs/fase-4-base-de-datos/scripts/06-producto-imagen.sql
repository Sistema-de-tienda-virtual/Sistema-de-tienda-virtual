-- =============================================================================
-- 06 — Catálogo: imagen del producto
-- Proyecto : Sistema de tienda virtual para floristeria
-- Motor    : MySQL 8.0.16 o superior
--
-- Motivo: HU-007 CA-1 y HU-008 CA-1 piden ver la imagen de cada producto en el
-- catálogo y en su detalle, pero el esquema de la Fase 4 no tiene dónde
-- guardarla: catálogo y carrito devuelven siempre la misma imagen de respaldo
-- (/imagenes/producto-sin-imagen.png).
--
-- Cambio:
--   1. producto.imagen_url (nullable): ruta pública de la imagen principal,
--      relativa al frontend (por ejemplo /imagenes/productos/ramo-rosas-rojas.jpg)
--      o una URL https. Si es nula, el backend sigue usando la imagen de
--      respaldo. La galería de varias imágenes por producto (tabla
--      producto_imagen) queda para cuando se acuerde la subida de archivos.
--
-- Es idempotente: se puede ejecutar varias veces sin error.
-- En una base ya creada: ver la sección "Cambios posteriores" de
-- diccionario-de-datos.md para aplicarlo sin borrar el volumen.
-- =============================================================================

USE floristeria_db;

SET @existe := (
  SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = DATABASE() AND table_name = 'producto' AND column_name = 'imagen_url'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE producto
     ADD COLUMN imagen_url VARCHAR(255) NULL AFTER descripcion,
     ADD CONSTRAINT ck_producto_imagen_url
       CHECK (imagen_url IS NULL OR imagen_url LIKE ''/%'' OR imagen_url LIKE ''https://%'')',
  'SELECT ''imagen_url ya existe'' AS aviso');
PREPARE sentencia FROM @sql;
EXECUTE sentencia;
DEALLOCATE PREPARE sentencia;
