-- Auditoría de solo lectura para floristeria_db (MySQL 8).
-- Seleccione la base esperada antes de ejecutar. Este archivo no altera datos.
USE floristeria_db;
SELECT VERSION() AS version_mysql, DATABASE() AS base_actual;
SELECT table_name, engine FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name IN
 ('inventario','movimiento_inventario','pago','pedido','item_pedido');
SELECT table_name, column_name, column_type, is_nullable, column_default, column_key
 FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name IN
 ('inventario','movimiento_inventario','pago','pedido','item_pedido')
 ORDER BY table_name, ordinal_position;
SELECT table_name, index_name, non_unique, seq_in_index, column_name
 FROM information_schema.statistics
 WHERE table_schema = DATABASE() AND table_name IN
 ('inventario','movimiento_inventario','pago','pedido','item_pedido')
 ORDER BY table_name, index_name, seq_in_index;
SELECT table_name, constraint_name, constraint_type
 FROM information_schema.table_constraints
 WHERE table_schema = DATABASE() AND table_name IN
 ('inventario','movimiento_inventario','pago','pedido','item_pedido')
 ORDER BY table_name, constraint_type, constraint_name;
SHOW CREATE TABLE inventario;
SHOW CREATE TABLE movimiento_inventario;
SHOW CREATE TABLE pago;
SHOW CREATE TABLE pedido;
SHOW CREATE TABLE item_pedido;
