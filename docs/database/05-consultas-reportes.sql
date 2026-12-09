-- =============================================================================
-- Aroma de Rosas | MySQL 8 | Inventario, movimientos, pagos y consultas
-- =============================================================================
-- Propósito:
--   Script no destructivo para Workbench. Las tres tablas indicadas ya existen
--   en floristeria_db. CREATE TABLE IF NOT EXISTS las deja intactas y, por ello,
--   NO añade columnas que falten ni migra datos.
--
-- Verificado en el servidor vivo MySQL 8.0.46 y contrastado con
-- docs/fase-4-base-de-datos/scripts/01-crear-tablas.sql.
-- Prerrequisitos existentes: producto(id_producto BIGINT UNSIGNED),
-- usuario(id_usuario BIGINT UNSIGNED), pedido(id_pedido BIGINT UNSIGNED),
-- item_pedido(id_pedido, id_producto, cantidad, precio_unitario).
--
-- Seguridad:
--   * No contiene DROP, TRUNCATE, DELETE, ALTER ni cambios de datos.
--   * DDL en MySQL puede causar commit implícito; no se presenta como reversible.
--   * No ejecutar en producción sin revisar el encabezado y las notas de
--     compatibilidad de las tablas que ya existen.
-- =============================================================================

USE floristeria_db;

SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 1. INVENTARIO
-- Relación actual: una fila por producto; id_producto es PK y FK.
-- El modelo vivo no tiene id_inventario, stock máximo, creado_en ni actualizado_en.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventario (
  id_producto         BIGINT UNSIGNED NOT NULL,
  stock_actual        INT             NOT NULL DEFAULT 0,
  umbral_stock_minimo INT                 NULL,
  CONSTRAINT pk_inventario PRIMARY KEY (id_producto),
  CONSTRAINT fk_inventario_producto
    FOREIGN KEY (id_producto) REFERENCES producto (id_producto)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_inventario_stock CHECK (stock_actual >= 0),
  CONSTRAINT ck_inventario_umbral
    CHECK (umbral_stock_minimo IS NULL OR umbral_stock_minimo >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 2. MOVIMIENTO_INVENTARIO
-- Relación actual con producto, usuario responsable y pedido opcional.
-- El modelo vivo no persiste saldo previo/posterior ni observaciones; no admite
-- AJUSTE. Los valores existentes son ENTRADA, VENTA y MERMA.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movimiento_inventario (
  id_movimiento BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_producto   BIGINT UNSIGNED NOT NULL,
  id_usuario    BIGINT UNSIGNED NOT NULL,
  id_pedido     BIGINT UNSIGNED     NULL,
  tipo          ENUM('ENTRADA','VENTA','MERMA') NOT NULL,
  cantidad      INT             NOT NULL,
  fecha         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo        VARCHAR(255)        NULL,
  CONSTRAINT pk_movimiento PRIMARY KEY (id_movimiento),
  CONSTRAINT fk_movimiento_producto
    FOREIGN KEY (id_producto) REFERENCES producto (id_producto)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movimiento_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movimiento_pedido
    FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_movimiento_cantidad CHECK (cantidad > 0),
  CONSTRAINT ck_movimiento_motivo_merma CHECK (
    tipo <> 'MERMA' OR (motivo IS NOT NULL AND CHAR_LENGTH(TRIM(motivo)) > 0)
  ),
  CONSTRAINT ck_movimiento_pedido_venta CHECK (
    (tipo = 'VENTA' AND id_pedido IS NOT NULL) OR
    (tipo <> 'VENTA' AND id_pedido IS NULL)
  ),
  INDEX ix_movimiento_producto_fecha (id_producto, fecha),
  INDEX ix_movimiento_tipo_fecha (tipo, fecha),
  INDEX ix_movimiento_usuario (id_usuario),
  INDEX ix_movimiento_pedido (id_pedido)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 3. PAGO
-- Relación actual: varios intentos de pago por pedido están permitidos; no hay
-- UNIQUE sobre id_pedido. El modelo vivo no guarda referencia de transacción,
-- proveedor, observaciones ni fechas de creación/actualización separadas.
-- El esquema de referencia admite PENDIENTE, APROBADO y RECHAZADO.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pago (
  id_pago    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_pedido  BIGINT UNSIGNED NOT NULL,
  monto      DECIMAL(12,2)   NOT NULL,
  metodo     ENUM('TARJETA','TRANSFERENCIA','CONTRAENTREGA') NOT NULL,
  fecha_hora DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  estado     ENUM('PENDIENTE','APROBADO','RECHAZADO') NOT NULL,
  CONSTRAINT pk_pago PRIMARY KEY (id_pago),
  CONSTRAINT fk_pago_pedido
    FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_pago_monto CHECK (monto > 0),
  INDEX ix_pago_pedido (id_pedido, fecha_hora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =============================================================================
-- CONSULTAS DE REPORTE
-- Configure el rango una vez. @hasta se incluye completo en consultas DATETIME.
-- Ventas entregadas se filtran por fecha_hora_entrega_real y estado ENTREGADO
-- (RN-48). No se altera ni duplica pedido/item_pedido.
-- =============================================================================
SET @fecha_desde = DATE('2026-01-01');
SET @fecha_hasta = DATE('2026-12-31');

-- 1) Ventas entregadas por fecha.
SELECT DATE(p.fecha_hora_entrega_real) AS fecha_entrega,
       COUNT(*) AS pedidos_entregados,
       SUM(p.total) AS total_entregado_cop
FROM pedido AS p
WHERE p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= @fecha_desde
  AND p.fecha_hora_entrega_real < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
GROUP BY DATE(p.fecha_hora_entrega_real)
ORDER BY fecha_entrega;

-- 2) Ventas entregadas agrupadas por semana calendario ISO (lunes a domingo).
SELECT DATE_SUB(DATE(p.fecha_hora_entrega_real),
                INTERVAL WEEKDAY(p.fecha_hora_entrega_real) DAY) AS semana_inicio,
       COUNT(*) AS pedidos_entregados,
       SUM(p.total) AS total_entregado_cop
FROM pedido AS p
WHERE p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= @fecha_desde
  AND p.fecha_hora_entrega_real < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
GROUP BY semana_inicio
ORDER BY semana_inicio;

-- 3) Total de pedidos entregados en el rango (RN-48).
SELECT COUNT(*) AS pedidos_entregados,
       COALESCE(SUM(p.total), 0.00) AS total_entregado_cop
FROM pedido AS p
WHERE p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= @fecha_desde
  AND p.fecha_hora_entrega_real < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY);

-- 4 y 5) Productos más vendidos y cantidad vendida en pedidos entregados.
SELECT pr.id_producto,
       pr.nombre AS producto,
       SUM(ip.cantidad) AS unidades_vendidas,
       SUM(ip.cantidad * ip.precio_unitario) AS ventas_producto_cop
FROM pedido AS p
JOIN item_pedido AS ip ON ip.id_pedido = p.id_pedido
JOIN producto AS pr ON pr.id_producto = ip.id_producto
WHERE p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= @fecha_desde
  AND p.fecha_hora_entrega_real < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
GROUP BY pr.id_producto, pr.nombre
ORDER BY unidades_vendidas DESC, pr.id_producto;

-- 6) Pedidos por estado, usando fecha de creación (no es un total de ventas).
SELECT p.estado, COUNT(*) AS cantidad_pedidos
FROM pedido AS p
WHERE p.fecha_creacion >= @fecha_desde
  AND p.fecha_creacion < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
GROUP BY p.estado
ORDER BY p.estado;

-- 7) Productos con alerta de stock configurada y productos agotados.
SELECT pr.id_producto, pr.nombre, i.stock_actual, i.umbral_stock_minimo,
       CASE WHEN i.stock_actual = 0 THEN 'AGOTADO'
            WHEN i.umbral_stock_minimo IS NOT NULL
             AND i.stock_actual <= i.umbral_stock_minimo THEN 'STOCK_BAJO'
            ELSE 'DISPONIBLE' END AS estado_inventario
FROM inventario AS i
JOIN producto AS pr ON pr.id_producto = i.id_producto
WHERE i.stock_actual = 0
   OR (i.umbral_stock_minimo IS NOT NULL
       AND i.stock_actual <= i.umbral_stock_minimo)
ORDER BY i.stock_actual, pr.nombre;

-- 8) Historial de movimientos por producto (parámetro de ejemplo: @id_producto).
SET @id_producto = NULL; -- Asigne un BIGINT de producto para filtrar.
SELECT m.id_movimiento, m.id_producto, pr.nombre AS producto,
       m.tipo, m.cantidad, m.fecha, m.motivo,
       m.id_usuario, u.nombre AS responsable, m.id_pedido
FROM movimiento_inventario AS m
JOIN producto AS pr ON pr.id_producto = m.id_producto
JOIN usuario AS u ON u.id_usuario = m.id_usuario
WHERE @id_producto IS NULL OR m.id_producto = @id_producto
ORDER BY m.fecha DESC, m.id_movimiento DESC;

-- 9) Historial de mermas dentro del rango.
SELECT m.id_movimiento, m.id_producto, pr.nombre AS producto,
       m.cantidad, m.motivo, m.fecha, m.id_usuario, u.nombre AS responsable
FROM movimiento_inventario AS m
JOIN producto AS pr ON pr.id_producto = m.id_producto
JOIN usuario AS u ON u.id_usuario = m.id_usuario
WHERE m.tipo = 'MERMA'
  AND m.fecha >= @fecha_desde
  AND m.fecha < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
ORDER BY m.fecha DESC, m.id_movimiento DESC;

-- 10) Historial de pagos (referencia de transacción y observaciones no existen).
SELECT pg.id_pago, pg.id_pedido, pg.fecha_hora, pg.monto, pg.metodo, pg.estado
FROM pago AS pg
WHERE pg.fecha_hora >= @fecha_desde
  AND pg.fecha_hora < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
ORDER BY pg.fecha_hora DESC, pg.id_pago DESC;

-- 11) Resumen de estados de pago existentes.
-- El resumen distingue pendientes y solo suma como ingreso las filas APROBADO.
SELECT COUNT(*) AS total_pagos,
       COALESCE(SUM(pg.estado = 'APROBADO'), 0) AS aprobados,
       COALESCE(SUM(pg.estado = 'RECHAZADO'), 0) AS rechazados,
       COALESCE(SUM(pg.estado = 'PENDIENTE'), 0) AS pendientes
FROM pago AS pg
WHERE pg.fecha_hora >= @fecha_desde
  AND pg.fecha_hora < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY);

-- =============================================================================
-- VERIFICACIONES (solo lectura)
-- =============================================================================
SHOW CREATE TABLE inventario;
SHOW CREATE TABLE movimiento_inventario;
SHOW CREATE TABLE pago;
SHOW CREATE TABLE producto;
SHOW CREATE TABLE usuario;
SHOW CREATE TABLE pedido;
SHOW CREATE TABLE item_pedido;

SELECT COUNT(*) AS inventarios_con_stock_negativo
FROM inventario WHERE stock_actual < 0;

SELECT COUNT(*) AS inventarios_con_umbral_negativo
FROM inventario WHERE umbral_stock_minimo < 0;

SELECT COUNT(*) AS movimientos_invalidos
FROM movimiento_inventario
WHERE cantidad <= 0
   OR (tipo = 'MERMA' AND (motivo IS NULL OR CHAR_LENGTH(TRIM(motivo)) = 0))
   OR (tipo = 'VENTA' AND id_pedido IS NULL)
   OR (tipo <> 'VENTA' AND id_pedido IS NOT NULL);

SELECT COUNT(*) AS pagos_con_monto_invalido
FROM pago WHERE monto <= 0;

SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('producto','usuario','pedido','item_pedido',
                     'inventario','movimiento_inventario','pago')
ORDER BY TABLE_NAME;

-- =============================================================================
-- LIMITACIONES CONSTATADAS DEL ESQUEMA EXISTENTE
-- =============================================================================
-- No se añadieron ni se inventaron columnas. Para cubrir el contrato ampliado
-- pedido en el documento haría falta una migración revisada y autorizada:
--   inventario: id propio, máximos y auditoría de creación/actualización;
--   movimiento: saldos anterior/posterior, observaciones, ajuste e idempotencia;
--   pago: referencia única, proveedor, transacción externa, pendiente,
--         observaciones y actualización.
-- El inventario real usa id_producto como PK. Los pagos reales solo guardan
-- APROBADO/RECHAZADO. Los movimientos reales guardan ENTRADA/VENTA/MERMA.
-- CREATE TABLE IF NOT EXISTS no modifica las tablas existentes: revisar SHOW
-- CREATE TABLE antes de usar este script en otra instancia.
-- =============================================================================

-- Ejecución segura en MySQL Workbench:
-- 1. Abrir este archivo y revisar el encabezado y LIMITACIONES.
-- 2. Conectar a la instancia correcta y confirmar floristeria_db.
-- 3. Revisar el script completo; los SET @... son variables de sesión de ejemplo.
-- 4. Ejecutar solo con autorización para la instancia elegida. En la base actual
--    CREATE TABLE IF NOT EXISTS no altera las tres tablas ya existentes; las
--    consultas posteriores son SELECT/SHOW de solo lectura.
