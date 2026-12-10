import { ErrorApi } from '../../comun/errores.js';
import { commercialDate } from './commercial-date.js';
import { id } from './esquemas.js';

const lockName = "SHA2(CONCAT('aroma-carrito:', DATABASE(), ':', ?), 256)";
const stockFields = 'p.estado, i.stock_actual AS stockActual';

function cartError(error) {
  if (error instanceof ErrorApi) return error;
  if (
    [
      'ER_LOCK_DEADLOCK',
      'ER_LOCK_WAIT_TIMEOUT',
      'ER_USER_LOCK_DEADLOCK',
    ].includes(error.code)
  ) {
    return new ErrorApi(
      409,
      'CARRITO_OCUPADO',
      'El carrito está ocupado. Inténtalo de nuevo.',
    );
  }
  if (
    [
      'ER_DUP_ENTRY',
      'ER_NO_REFERENCED_ROW_2',
      'ER_CHECK_CONSTRAINT_VIOLATED',
    ].includes(error.code)
  ) {
    return new ErrorApi(
      409,
      'CONFLICTO_CARRITO',
      'El carrito cambió. Actualiza la página e inténtalo de nuevo.',
    );
  }
  return new ErrorApi(
    503,
    'SERVICIO_NO_DISPONIBLE',
    'No fue posible conectar con la base de datos.',
  );
}

async function execute(connection, sql, parameters) {
  const [result] = await connection.execute({ sql, timeout: 5000 }, parameters);
  return result;
}

async function first(connection, sql, parameters) {
  const [result] = await execute(connection, sql, parameters);
  return result;
}

function normalizeUserId(userId) {
  const value = Number.isSafeInteger(userId) && userId > 0 ? String(userId) : userId;
  const result = id.safeParse(value);
  if (!result.success) {
    throw new ErrorApi(400, 'DATOS_INVALIDOS', 'El identificador del cliente no es válido.');
  }
  return result.data;
}

export async function adquirirBloqueoCarrito(connection, userId) {
  const normalizedId = normalizeUserId(userId);
  try {
    const lock = await first(connection, `SELECT GET_LOCK(${lockName}, 3) AS status`, [normalizedId]);
    if (lock?.status === 1) return true;
    if (lock?.status === 0) return false;
    throw new Error('Resultado de GET_LOCK incierto.');
  } catch (error) {
    throw cartError(error);
  }
}

export async function liberarBloqueoCarrito(connection, userId) {
  const normalizedId = normalizeUserId(userId);
  try {
    const lock = await first(connection, `SELECT RELEASE_LOCK(${lockName}) AS status`, [normalizedId]);
    return lock?.status === 1;
  } catch (error) {
    throw cartError(error);
  }
}

export async function conOperacionesCarrito(connection, userId, callback) {
  const normalizedId = normalizeUserId(userId);
  try {
    return await callback(operations(connection, normalizedId, () => new Date()));
  } catch (error) {
    throw cartError(error);
  }
}

function operations(connection, userId, now) {
  return {
    read: () =>
      execute(
        connection,
        `
      WITH lineas AS (
        SELECT ic.id_item_carrito, ic.id_producto, ic.cantidad
        FROM carrito c JOIN item_carrito ic ON ic.id_carrito = c.id_carrito
        WHERE c.id_usuario = CAST(? AS UNSIGNED)
      ), candidatas AS (
        SELECT l.id_producto, pr.id_promocion, pr.descripcion, pr.porcentaje_descuento,
               ROW_NUMBER() OVER (
                 PARTITION BY l.id_producto
                 ORDER BY pr.porcentaje_descuento DESC, pr.id_promocion ASC
               ) AS prioridad
        FROM lineas l
        JOIN producto_promocion pp ON pp.id_producto = l.id_producto
        JOIN promocion pr ON pr.id_promocion = pp.id_promocion
        WHERE pr.estado = 'ACTIVA' AND CAST(? AS DATE) BETWEEN pr.fecha_inicio AND pr.fecha_fin
          AND pr.porcentaje_descuento > 0 AND pr.porcentaje_descuento <= 100
      )
      SELECT CAST(l.id_item_carrito AS CHAR) AS id, CAST(p.id_producto AS CHAR) AS productoId,
             p.nombre, p.imagen_url AS imagenUrl, CAST(p.precio AS CHAR) AS precioUnitario, l.cantidad, ${stockFields},
             CAST(pr.id_promocion AS CHAR) AS promocionId,
             pr.descripcion AS promocionDescripcion, CAST(pr.porcentaje_descuento AS CHAR) AS promocionPorcentaje
      FROM lineas l
      JOIN producto p ON p.id_producto = l.id_producto
      LEFT JOIN inventario i ON i.id_producto = p.id_producto
      LEFT JOIN candidatas pr ON pr.id_producto = l.id_producto AND pr.prioridad = 1
      ORDER BY l.id_item_carrito
    `,
        [userId, commercialDate(now())],
      ),
    findCart: () =>
      first(
        connection,
        `
      SELECT CAST(id_carrito AS CHAR) AS id FROM carrito WHERE id_usuario = CAST(? AS UNSIGNED)
    `,
        [userId],
      ),
    createCart: () =>
      execute(connection, 'INSERT INTO carrito (id_usuario) VALUES (?)', [
        userId,
      ]),
    findProduct: (productId) =>
      first(
        connection,
        `
      SELECT ${stockFields}
      FROM producto p LEFT JOIN inventario i ON i.id_producto = p.id_producto
      WHERE p.id_producto = CAST(? AS UNSIGNED)
    `,
        [productId],
      ),
    findProductLine: (cartId, productId) =>
      first(
        connection,
        `
      SELECT CAST(id_item_carrito AS CHAR) AS id, cantidad FROM item_carrito
      WHERE id_carrito = CAST(? AS UNSIGNED) AND id_producto = CAST(? AS UNSIGNED)
    `,
        [cartId, productId],
      ),
    findOwnLine: (id) =>
      first(
        connection,
        `
      SELECT CAST(c.id_carrito AS CHAR) AS cartId, ic.cantidad, ${stockFields}
      FROM item_carrito ic
      JOIN carrito c ON c.id_carrito = ic.id_carrito
      JOIN producto p ON p.id_producto = ic.id_producto
      LEFT JOIN inventario i ON i.id_producto = p.id_producto
      WHERE ic.id_item_carrito = CAST(? AS UNSIGNED) AND c.id_usuario = CAST(? AS UNSIGNED)
    `,
        [id, userId],
      ),
    insertLine: (cartId, productId, quantity) =>
      execute(
        connection,
        `
      INSERT INTO item_carrito (id_carrito, id_producto, cantidad) VALUES (?, ?, ?)
    `,
        [cartId, productId, quantity],
      ),
    updateLine: (cartId, id, quantity) =>
      execute(
        connection,
        `
      UPDATE item_carrito SET cantidad = ?
      WHERE id_carrito = CAST(? AS UNSIGNED) AND id_item_carrito = CAST(? AS UNSIGNED)
    `,
        [quantity, cartId, id],
      ),
    deleteLine: (cartId, id) =>
      execute(
        connection,
        `
      DELETE FROM item_carrito
      WHERE id_carrito = CAST(? AS UNSIGNED) AND id_item_carrito = CAST(? AS UNSIGNED)
    `,
        [cartId, id],
      ),
    clear: () =>
      execute(
        connection,
        `DELETE ic FROM carrito c JOIN item_carrito ic ON ic.id_carrito = c.id_carrito
         WHERE c.id_usuario = CAST(? AS UNSIGNED)`,
        [userId],
      ),
  };
}

export function createCartRepository(pool, { now = () => new Date() } = {}) {
  return {
    async read(userId) {
      try {
        return await operations(pool, userId, now).read();
      } catch (error) {
        throw cartError(error);
      }
    },
    async transaction(userId, callback) {
      let connection;
      let locked = false;
      let reusable = false;

      try {
        connection = await pool.getConnection();
        locked = await adquirirBloqueoCarrito(connection, userId);
        reusable = true;
        if (!locked) {
          throw new ErrorApi(
            409,
            'CARRITO_OCUPADO',
            'El carrito está ocupado. Inténtalo de nuevo.',
          );
        }

        try {
          await connection.beginTransaction();
          const result = await callback(operations(connection, userId, now));
          try {
            await connection.commit();
          } catch (error) {
            reusable = false;
            throw error;
          }
          return result;
        } catch (error) {
          try {
            await connection.rollback();
          } catch {
            reusable = false;
          }
          throw error;
        }
      } catch (error) {
        throw cartError(error);
      } finally {
        if (connection) {
          if (locked && reusable) {
            try {
              reusable = await liberarBloqueoCarrito(connection, userId);
            } catch {
              reusable = false;
            }
          }
          if (reusable) connection.release();
          else connection.destroy();
        }
      }
    },
  };
}
