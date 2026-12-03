-- =============================================================================
-- 04 — Rol EMPLEADO
-- Proyecto : Sistema de tienda virtual para floristeria
-- Motor    : MySQL 8.0.16 o superior
--
-- Motivo: 02-datos-prueba.sql crea los roles ADMINISTRADOR, CLIENTE y
-- REPARTIDOR, pero el sistema tambien necesita EMPLEADO:
--   * RF-006 / RN-06: el administrador crea cuentas de empleados y repartidores.
--   * RF-037 a RF-040: el empleado gestiona inventario y registra merma.
--   * Pantallas A02 (seleccion de rol) y AD51 (crear cuenta y roles).
--
-- No cambia la estructura: solo agrega una fila al catalogo `rol`.
-- Es idempotente: se puede ejecutar varias veces sin duplicar el rol.
-- =============================================================================

USE floristeria_db;

INSERT INTO rol (nombre, descripcion)
SELECT 'EMPLEADO', 'Gestiona pedidos en preparacion, inventario y merma'
WHERE NOT EXISTS (SELECT 1 FROM rol WHERE nombre = 'EMPLEADO');
