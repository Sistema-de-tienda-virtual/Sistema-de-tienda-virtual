-- Consultas de referencia para responsabilidad 4.4.
-- Basadas en docs/fase-4-base-de-datos/scripts/03-consultas.sql y adaptadas
-- para RN-48. Solo SELECT/SHOW y variables de sesión; no ejecuta escrituras.
USE floristeria_db;

SET @fecha_desde = DATE('2026-01-01');
SET @fecha_hasta = DATE('2026-12-31');

-- Ventas: solo pedidos ENTREGADO y fecha real de entrega (RN-48).
SELECT COUNT(*) AS pedidos_entregados,
       COALESCE(SUM(p.total), 0.00) AS total_entregado
FROM pedido p
WHERE p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= @fecha_desde
  AND p.fecha_hora_entrega_real < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY);

-- Ventas agrupadas por semana calendario (lunes a domingo).
SELECT DATE_SUB(DATE(p.fecha_hora_entrega_real),
                INTERVAL WEEKDAY(p.fecha_hora_entrega_real) DAY) AS semana_inicio,
       COUNT(*) AS pedidos_entregados,
       COALESCE(SUM(p.total), 0.00) AS total_entregado
FROM pedido p
WHERE p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= @fecha_desde
  AND p.fecha_hora_entrega_real < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
GROUP BY semana_inicio
ORDER BY semana_inicio;

-- Ranking: únicamente items de pedidos ENTREGADO (RN-48).
SELECT pr.id_producto, pr.nombre AS producto,
       SUM(ip.cantidad) AS unidades_vendidas,
       SUM(ip.cantidad * ip.precio_unitario) AS ventas_producto
FROM pedido p
JOIN item_pedido ip ON ip.id_pedido = p.id_pedido
JOIN producto pr ON pr.id_producto = ip.id_producto
WHERE p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= @fecha_desde
  AND p.fecha_hora_entrega_real < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
GROUP BY pr.id_producto, pr.nombre
ORDER BY unidades_vendidas DESC, pr.id_producto
LIMIT 10;

-- Conteo operativo por fecha de creación; no es un total de ventas.
SELECT p.estado, COUNT(*) AS cantidad_pedidos
FROM pedido p
WHERE p.fecha_creacion >= @fecha_desde
  AND p.fecha_creacion < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY)
GROUP BY p.estado
ORDER BY p.estado;

-- Alertas basadas exclusivamente en el umbral almacenado.
SELECT pr.id_producto, pr.nombre, i.stock_actual, i.umbral_stock_minimo,
       CASE WHEN i.stock_actual = 0 THEN 'AGOTADO'
            WHEN i.umbral_stock_minimo IS NOT NULL
             AND i.stock_actual <= i.umbral_stock_minimo THEN 'STOCK_BAJO'
            ELSE 'DISPONIBLE' END AS estado_inventario
FROM inventario i
JOIN producto pr ON pr.id_producto = i.id_producto
WHERE i.stock_actual = 0
   OR (i.umbral_stock_minimo IS NOT NULL
       AND i.stock_actual <= i.umbral_stock_minimo)
ORDER BY i.stock_actual, pr.nombre;

-- Resumen de pagos; PENDIENTE está disponible tras migración 03.
SELECT COUNT(*) AS total_pagos,
       COALESCE(SUM(estado = 'APROBADO'), 0) AS aprobados,
       COALESCE(SUM(estado = 'PENDIENTE'), 0) AS pendientes,
       COALESCE(SUM(estado = 'RECHAZADO'), 0) AS rechazados,
       COALESCE(SUM(CASE WHEN estado = 'APROBADO' THEN monto ELSE 0 END), 0.00) AS monto_aprobado
FROM pago
WHERE fecha_hora >= @fecha_desde
  AND fecha_hora < DATE_ADD(@fecha_hasta, INTERVAL 1 DAY);

-- Verificación rápida de tablas de responsabilidad y sus dependencias.
SHOW CREATE TABLE inventario;
SHOW CREATE TABLE movimiento_inventario;
SHOW CREATE TABLE pago;
SHOW CREATE TABLE pedido;
SHOW CREATE TABLE item_pedido;
