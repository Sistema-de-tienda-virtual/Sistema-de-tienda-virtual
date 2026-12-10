import { consultar, consultarUno } from '../../config/db.js';
import { ErrorApi } from '../../comun/errores.js';
import { commercialDate } from '../carrito/commercial-date.js';

const catalogo = `WITH promociones_vigentes AS (
  SELECT pp.id_producto, pr.porcentaje_descuento,
    ROW_NUMBER() OVER (
      PARTITION BY pp.id_producto
      ORDER BY pr.porcentaje_descuento DESC, pr.id_promocion ASC
    ) AS prioridad
  FROM producto_promocion pp
  JOIN promocion pr ON pr.id_promocion = pp.id_promocion
  WHERE pr.estado = 'ACTIVA'
    AND CAST(? AS DATE) BETWEEN pr.fecha_inicio AND pr.fecha_fin
    AND pr.porcentaje_descuento > 0 AND pr.porcentaje_descuento <= 100
), productos_catalogo AS (
  SELECT p.id_producto, p.nombre,
    CAST(ROUND(
      p.precio * (100 - COALESCE(pv.porcentaje_descuento, 0)) / 100, 2
    ) AS DECIMAL(12, 2)) AS precio,
    p.id_categoria AS categoriaId, c.nombre AS categoriaNombre,
    c.estado AS categoriaEstado, i.stock_actual AS stockActual, p.descripcion, p.imagen_url AS imagenUrl
  FROM producto p
  JOIN categoria c ON c.id_categoria = p.id_categoria
  LEFT JOIN inventario i ON i.id_producto = p.id_producto
  LEFT JOIN promociones_vigentes pv
    ON pv.id_producto = p.id_producto AND pv.prioridad = 1
  WHERE p.estado = 'ACTIVO'
)`;
const campos = `CAST(p.id_producto AS CHAR) AS id, p.nombre, CAST(p.precio AS CHAR) AS precio,
  CAST(p.categoriaId AS CHAR) AS categoriaId, p.categoriaNombre, p.stockActual, p.imagenUrl`;
const origen = 'FROM productos_catalogo p';

const erroresConexion = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
  'PROTOCOL_CONNECTION_LOST',
  'PROTOCOL_SEQUENCE_TIMEOUT',
  'ER_CON_COUNT_ERROR',
  'ER_ACCESS_DENIED_ERROR',
]);

async function leer(operacion, sql, parametros = []) {
  try {
    return await operacion(sql, parametros);
  } catch (error) {
    if (!erroresConexion.has(error.code)) throw error;
    throw new ErrorApi(
      503,
      'SERVICIO_NO_DISPONIBLE',
      'No fue posible conectar con la base de datos.',
    );
  }
}

export function listar(
  { busqueda, categoria, ocasion, precioMin, precioMax },
  limite,
  offset,
) {
  const condiciones = [];
  const parametros = [commercialDate(new Date())];
  if (busqueda) {
    condiciones.push("p.nombre COLLATE utf8mb4_0900_ai_ci LIKE ? ESCAPE '!'");
    parametros.push(`%${busqueda.replace(/[!%_]/g, '!$&')}%`);
  }
  if (categoria) {
    condiciones.push("p.categoriaId = ? AND p.categoriaEstado = 'ACTIVA'");
    parametros.push(categoria);
  }
  if (ocasion) {
    condiciones.push(`EXISTS (
      SELECT 1 FROM producto_ocasion po JOIN ocasion o ON o.id_ocasion = po.id_ocasion
      WHERE po.id_producto = p.id_producto AND po.id_ocasion = ? AND o.estado = 'ACTIVA'
    )`);
    parametros.push(ocasion);
  }
  if (precioMin !== undefined) {
    condiciones.push('p.precio >= CAST(? AS DECIMAL(12, 2))');
    parametros.push(precioMin);
  }
  if (precioMax !== undefined) {
    condiciones.push('p.precio <= CAST(? AS DECIMAL(12, 2))');
    parametros.push(precioMax);
  }
  const filtros = condiciones.map((condicion) => ` AND ${condicion}`).join('');
  return leer(
    consultar,
    `${catalogo}
    , filtrados AS (SELECT p.* ${origen} WHERE 1 = 1${filtros})
    SELECT ${campos}, conteo.totalProductos
    FROM (SELECT COUNT(*) AS totalProductos FROM filtrados) conteo
    LEFT JOIN (SELECT * FROM filtrados ORDER BY nombre, id_producto LIMIT ? OFFSET ?) p ON TRUE
    ORDER BY p.nombre, p.id_producto`,
    [...parametros, String(limite), String(offset)],
  );
}

export function buscar(id) {
  return leer(
    consultarUno,
    `${catalogo}
    SELECT ${campos}, p.descripcion ${origen}
    WHERE p.id_producto = CAST(? AS UNSIGNED)`,
    [commercialDate(new Date()), id],
  );
}

export function ocasionesProducto(id) {
  return leer(
    consultar,
    `SELECT CAST(o.id_ocasion AS CHAR) AS id, o.nombre
    FROM producto_ocasion po JOIN ocasion o ON o.id_ocasion = po.id_ocasion
    WHERE po.id_producto = CAST(? AS UNSIGNED) AND o.estado = 'ACTIVA'
    ORDER BY o.nombre, o.id_ocasion`,
    [id],
  );
}

export function categoriasActivas() {
  return leer(
    consultar,
    `SELECT CAST(id_categoria AS CHAR) AS id, nombre
    FROM categoria WHERE estado = 'ACTIVA' ORDER BY nombre, id_categoria`,
  );
}

export function ocasionesActivas() {
  return leer(
    consultar,
    `SELECT CAST(id_ocasion AS CHAR) AS id, nombre
    FROM ocasion WHERE estado = 'ACTIVA' ORDER BY nombre, id_ocasion`,
  );
}
