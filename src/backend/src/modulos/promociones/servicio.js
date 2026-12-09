import { ErrorApi, errores } from '../../comun/errores.js';
import { consultar, pool } from '../../config/db.js';
import { commercialDate } from '../carrito/commercial-date.js';

const consultaPromociones = `
  SELECT CAST(p.id_promocion AS CHAR) AS id, p.descripcion AS nombre,
         CAST(p.porcentaje_descuento AS CHAR) AS porcentaje,
         p.fecha_inicio AS inicio, p.fecha_fin AS fin, p.estado,
         CAST(pr.id_producto AS CHAR) AS productoId, pr.nombre AS productoNombre
  FROM promocion p
  LEFT JOIN producto_promocion pp ON pp.id_promocion = p.id_promocion
  LEFT JOIN producto pr ON pr.id_producto = pp.id_producto
`;

function agrupar(filas) {
  const promociones = new Map();
  const hoy = commercialDate(new Date());
  for (const { productoId, productoNombre, ...fila } of filas) {
    if (!promociones.has(fila.id)) {
      let vigencia = fila.estado;
      if (vigencia === 'ACTIVA' && hoy < fila.inicio) vigencia = 'PROGRAMADA';
      if (vigencia === 'ACTIVA' && hoy > fila.fin) vigencia = 'FINALIZADA';
      promociones.set(fila.id, { ...fila, vigencia, productos: [] });
    }
    if (productoId) promociones.get(fila.id).productos.push({ id: productoId, nombre: productoNombre });
  }
  return [...promociones.values()];
}

export async function listar() {
  return agrupar(await consultar(consultaPromociones + ' ORDER BY p.fecha_inicio DESC, p.id_promocion DESC, pr.nombre, pr.id_producto'));
}

function detalle(filas) {
  const [promocion] = agrupar(filas);
  if (!promocion) throw errores.noEncontrado('La promoción no existe.');
  return promocion;
}

const consultaDetalle = consultaPromociones + ' WHERE p.id_promocion = CAST(? AS UNSIGNED) ORDER BY pr.nombre, pr.id_producto';

export async function obtener(id) {
  return detalle(await consultar(consultaDetalle, [id]));
}

export async function guardar(datos, id = null) {
  const conexion = await pool.getConnection();
  try {
    // Cada lectura de conflictos debe observar el último escritor del producto.
    await conexion.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await conexion.beginTransaction();
    let estado = 'ACTIVA';
    let anteriores = [];
    if (id) {
      const [[actual]] = await conexion.execute(
        'SELECT estado FROM promocion WHERE id_promocion = CAST(? AS UNSIGNED) FOR UPDATE', [id],
      );
      if (!actual) throw errores.noEncontrado('La promoción no existe.');
      estado = actual.estado;
      [anteriores] = await conexion.execute(
        'SELECT CAST(id_producto AS CHAR) AS id FROM producto_promocion WHERE id_promocion = CAST(? AS UNSIGNED)', [id],
      );
    }

    const ids = [...new Set([...datos.productos, ...anteriores.map((producto) => producto.id)])];
    ids.sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
    for (const producto of ids) {
      const [[fila]] = await conexion.execute(
        'SELECT id_producto FROM producto WHERE id_producto = CAST(? AS UNSIGNED) FOR UPDATE', [producto],
      );
      if (!fila) throw errores.validacion([{ campo: 'productos', mensaje: 'Uno o más productos no existen.' }]);
    }

    const marcadores = datos.productos.map(() => 'CAST(? AS UNSIGNED)').join(', ');
    if (estado === 'ACTIVA') {
      const [conflictos] = await conexion.execute(
        `SELECT pr.nombre AS producto, p.descripcion AS promocion, p.fecha_inicio AS inicio, p.fecha_fin AS fin
         FROM producto_promocion pp
         JOIN promocion p ON p.id_promocion = pp.id_promocion
         JOIN producto pr ON pr.id_producto = pp.id_producto
         WHERE pp.id_producto IN (${marcadores}) AND p.estado = 'ACTIVA'
           AND p.fecha_inicio <= ? AND p.fecha_fin >= ?
           AND (CAST(? AS UNSIGNED) IS NULL OR p.id_promocion <> CAST(? AS UNSIGNED))
         ORDER BY pp.id_producto, p.fecha_inicio, p.id_promocion`,
        [...datos.productos, datos.fin, datos.inicio, id, id],
      );
      if (conflictos.length) {
        throw new ErrorApi(409, 'PROMOCIONES_SUPERPUESTAS', 'Hay una promoción activa', conflictos.map((conflicto) => ({
          campo: 'productos', mensaje: 'El producto ya pertenece a una promoción en ese periodo.', ...conflicto,
        })));
      }
    }

    const valores = [datos.nombre, datos.porcentaje, datos.inicio, datos.fin];
    if (id) {
      await conexion.execute(
        'UPDATE promocion SET descripcion = ?, porcentaje_descuento = ?, fecha_inicio = ?, fecha_fin = ? WHERE id_promocion = CAST(? AS UNSIGNED)',
        [...valores, id],
      );
      await conexion.execute('DELETE FROM producto_promocion WHERE id_promocion = CAST(? AS UNSIGNED)', [id]);
    } else {
      await conexion.execute(
        "INSERT INTO promocion (descripcion, porcentaje_descuento, fecha_inicio, fecha_fin, estado) VALUES (?, ?, ?, ?, 'ACTIVA')",
        valores,
      );
      const [[creada]] = await conexion.query('SELECT CAST(LAST_INSERT_ID() AS CHAR) AS id');
      id = creada.id;
    }
    const pares = datos.productos.map(() => '(CAST(? AS UNSIGNED), CAST(? AS UNSIGNED))').join(', ');
    await conexion.execute(
      'INSERT INTO producto_promocion (id_producto, id_promocion) VALUES ' + pares,
      datos.productos.flatMap((producto) => [producto, id]),
    );
    const [filas] = await conexion.execute(consultaDetalle, [id]);
    const resultado = detalle(filas);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}
