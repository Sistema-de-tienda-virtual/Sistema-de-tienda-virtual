-- =============================================================================
-- 05 — Pedidos: teléfono del destinatario, estado NO_ENTREGADO e historial
-- Proyecto : Sistema de tienda virtual para floristeria
-- Motor    : MySQL 8.0.16 o superior
--
-- Motivo: el esquema de la Fase 4 no puede guardar datos que piden historias
-- del MVP del modulo de pedidos y entregas:
--   * HU-023 CA-1 / RN-22: el pedido guarda nombre, TELEFONO y direccion del
--     destinatario. Hoy solo esta el nombre.
--   * HU-036 CA-4 / RF-036: el repartidor marca "No entregado" con un motivo y
--     el administrador decide si reprograma o cancela. El ENUM de estados no
--     tiene ese valor.
--   * HU-033 CA-1 y CA-3: se registra la fecha y hora de cada cambio de estado
--     y el motivo de una cancelacion. No hay donde guardarlo.
--
-- Cambios:
--   1. pedido.telefono_destinatario (nullable: los pedidos anteriores no lo
--      tienen; el checkout lo exige desde el backend).
--   2. pedido.estado agrega NO_ENTREGADO al final del ENUM (no cambia el valor
--      de los estados existentes).
--   3. Tabla historial_estado_pedido: quien, cuando, de que estado a cual y
--      el motivo (obligatorio al cancelar o al marcar NO_ENTREGADO).
--
-- Es idempotente: se puede ejecutar varias veces sin error ni duplicados.
-- En una base ya creada: ver la seccion "Cambios posteriores" de
-- diccionario-de-datos.md para aplicarlo sin borrar el volumen.
-- =============================================================================

USE floristeria_db;

-- -----------------------------------------------------------------------------
-- 1. Telefono del destinatario (HU-023 CA-1, RN-22)
-- -----------------------------------------------------------------------------
SET @existe := (
  SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = DATABASE() AND table_name = 'pedido' AND column_name = 'telefono_destinatario'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE pedido
     ADD COLUMN telefono_destinatario VARCHAR(20) NULL AFTER nombre_destinatario,
     ADD CONSTRAINT ck_pedido_telefono_destinatario
       CHECK (telefono_destinatario IS NULL OR CHAR_LENGTH(TRIM(telefono_destinatario)) >= 7)',
  'SELECT ''telefono_destinatario ya existe'' AS aviso');
PREPARE sentencia FROM @sql;
EXECUTE sentencia;
DEALLOCATE PREPARE sentencia;

-- -----------------------------------------------------------------------------
-- 2. Estado NO_ENTREGADO (HU-036 CA-4). Se agrega al final del ENUM: los valores
--    existentes conservan su posicion y MySQL no reescribe la tabla.
--    Ciclo propuesto: EN_CAMINO -> NO_ENTREGADO -> EN_PREPARACION (reprogramar)
--    o CANCELADO. ck_pedido_entrega_real no cambia: NO_ENTREGADO no lleva fecha real.
-- -----------------------------------------------------------------------------
ALTER TABLE pedido
  MODIFY COLUMN estado
    ENUM('CONFIRMADO','EN_PREPARACION','EN_CAMINO','ENTREGADO','CANCELADO','NO_ENTREGADO')
    NOT NULL DEFAULT 'CONFIRMADO';

-- -----------------------------------------------------------------------------
-- 3. Historial de estados (HU-033 CA-1 y CA-3, HU-036 CA-4)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS historial_estado_pedido (
  id_historial     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_pedido        BIGINT UNSIGNED NOT NULL,
  -- Quien hizo el cambio: el cliente al confirmar, el administrador o el repartidor.
  id_usuario       BIGINT UNSIGNED NOT NULL,
  -- NULL en el primer registro, cuando el pedido se crea CONFIRMADO.
  estado_anterior  ENUM('CONFIRMADO','EN_PREPARACION','EN_CAMINO','ENTREGADO','CANCELADO','NO_ENTREGADO') NULL,
  estado_nuevo     ENUM('CONFIRMADO','EN_PREPARACION','EN_CAMINO','ENTREGADO','CANCELADO','NO_ENTREGADO') NOT NULL,
  motivo           VARCHAR(255) NULL,
  fecha_hora       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_historial_estado_pedido PRIMARY KEY (id_historial),
  -- El historial es parte del pedido: si un pedido se borra (solo en pruebas),
  -- su historial se va con el.
  CONSTRAINT fk_historial_pedido FOREIGN KEY (id_pedido)
    REFERENCES pedido (id_pedido) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_historial_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuario (id_usuario) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_historial_cambio CHECK (estado_anterior IS NULL OR estado_anterior <> estado_nuevo),
  -- HU-033 CA-3 y HU-036 CA-4: cancelar o no entregar exige el motivo.
  CONSTRAINT ck_historial_motivo CHECK (
    estado_nuevo NOT IN ('CANCELADO','NO_ENTREGADO')
    OR (motivo IS NOT NULL AND CHAR_LENGTH(TRIM(motivo)) > 0)
  ),
  -- Linea de tiempo de un pedido (detalle del cliente y del administrador).
  INDEX ix_historial_pedido_fecha (id_pedido, fecha_hora),
  INDEX ix_historial_usuario (id_usuario)
) ENGINE = InnoDB;
