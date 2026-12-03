import { consultar, consultarUno, pool, transaccion } from '../../config/db.js';
import { errores } from '../../comun/errores.js';

// ---------------------------------------------------------------------------
// Productos: HU-009, HU-010, HU-011
// ---------------------------------------------------------------------------

/** Código visible en el panel (AD20): PR-001, PR-002, ... */
export const codigoProducto = (id) => `PR-${String(id).padStart(3, '0')}`;

const SELECT_PRODUCTO = `
  SELECT p.id_producto AS id, p.nombre, p.descripcion, p.precio, p.fecha_ingreso AS fechaIngreso,
         p.vida_util_estimada_dias AS vidaUtilDias, p.estado,
         p.id_categoria AS idCategoria, c.nombre AS categoria,
         COALESCE(i.stock_actual, 0) AS stock, i.umbral_stock_minimo AS umbralStockMinimo,
         (SELECT GROUP_CONCAT(po.id_ocasion ORDER BY po.id_ocasion) FROM producto_ocasion po
           WHERE po.id_producto = p.id_producto) AS idsOcasiones,
         (SELECT GROUP_CONCAT(o.nombre ORDER BY o.nombre SEPARATOR ', ') FROM producto_ocasion po
           JOIN ocasion o ON o.id_ocasion = po.id_ocasion WHERE po.id_producto = p.id_producto) AS nombresOcasiones
    FROM producto p
    JOIN categoria c ON c.id_categoria = p.id_categoria
    LEFT JOIN inventario i ON i.id_producto = p.id_producto`;

function aProducto(fila) {
  const { idsOcasiones, nombresOcasiones, ...resto } = fila;
  return {
    ...resto,
    codigo: codigoProducto(fila.id),
    ocasiones: idsOcasiones ? idsOcasiones.split(',').map(Number) : [],
    nombresOcasiones: nombresOcasiones ?? '',
  };
}

/** AD20 Listado de productos, con búsqueda por nombre, categoría u ocasión. */
export async function listarProductos({ busqueda, categoria, estado }) {
  const condiciones = [];
  const parametros = [];
  if (busqueda) {
    const patron = `%${busqueda}%`;
    condiciones.push(`(p.nombre LIKE ? OR c.nombre LIKE ? OR EXISTS (
      SELECT 1 FROM producto_ocasion po JOIN ocasion o ON o.id_ocasion = po.id_ocasion
       WHERE po.id_producto = p.id_producto AND o.nombre LIKE ?))`);
    parametros.push(patron, patron, patron);
  }
  if (categoria) {
    condiciones.push('p.id_categoria = ?');
    parametros.push(categoria);
  }
  if (estado) {
    condiciones.push('p.estado = ?');
    parametros.push(estado);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  return (await consultar(`${SELECT_PRODUCTO} ${donde} ORDER BY p.id_producto`, parametros)).map(aProducto);
}

/** AD24 Detalle del producto. */
export async function obtenerProducto(id) {
  const fila = await consultarUno(`${SELECT_PRODUCTO} WHERE p.id_producto = ?`, [id]);
  if (!fila) throw errores.noEncontrado('El producto no existe.');
  return aProducto(fila);
}

/** Verifica que la categoría y las ocasiones existan y estén activas. */
async function validarReferencias(cx, { idCategoria, ocasiones }, idProducto) {
  const detalles = [];
  const [cat] = await cx.execute('SELECT estado FROM categoria WHERE id_categoria = ?', [idCategoria]);
  if (!cat.length) detalles.push({ campo: 'idCategoria', mensaje: 'La categoría no existe.' });
  else if (cat[0].estado !== 'ACTIVA') {
    // Al editar se permite conservar la categoría que ya tenía aunque ahora esté inactiva.
    const [actual] = idProducto ? await cx.execute('SELECT id_categoria FROM producto WHERE id_producto = ?', [idProducto]) : [[]];
    if (actual[0]?.id_categoria !== idCategoria) detalles.push({ campo: 'idCategoria', mensaje: 'La categoría está inactiva.' });
  }
  if (ocasiones.length) {
    const [filas] = await cx.query('SELECT id_ocasion FROM ocasion WHERE id_ocasion IN (?)', [ocasiones]);
    if (filas.length !== ocasiones.length) detalles.push({ campo: 'ocasiones', mensaje: 'Alguna de las ocasiones no existe.' });
  }
  if (detalles.length) throw errores.validacion(detalles);
}

async function guardarOcasiones(cx, idProducto, ocasiones) {
  await cx.execute('DELETE FROM producto_ocasion WHERE id_producto = ?', [idProducto]);
  for (const idOcasion of ocasiones) {
    await cx.execute('INSERT INTO producto_ocasion (id_producto, id_ocasion) VALUES (?, ?)', [idProducto, idOcasion]);
  }
}

/**
 * AD21 Crear producto. HU-009.
 * Crea también su fila de inventario (1:1). El stock inicial entra como un
 * movimiento ENTRADA a nombre de quien crea el producto, porque el stock solo
 * cambia mediante movimientos (RN-15).
 */
export async function crearProducto(datos, idUsuario) {
  const id = await transaccion(async (cx) => {
    await validarReferencias(cx, datos);
    const [r] = await cx.execute(
      `INSERT INTO producto (id_categoria, nombre, descripcion, precio, fecha_ingreso, vida_util_estimada_dias, estado)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVO')`,
      [datos.idCategoria, datos.nombre, datos.descripcion, datos.precio, datos.fechaIngreso, datos.vidaUtilDias],
    );
    await guardarOcasiones(cx, r.insertId, datos.ocasiones);
    await cx.execute('INSERT INTO inventario (id_producto, stock_actual) VALUES (?, 0)', [r.insertId]);
    if (datos.stockInicial > 0) {
      await cx.execute(
        `INSERT INTO movimiento_inventario (id_producto, id_usuario, id_pedido, tipo, cantidad, motivo)
         VALUES (?, ?, NULL, 'ENTRADA', ?, 'Stock inicial al crear el producto')`,
        [r.insertId, idUsuario, datos.stockInicial],
      );
      await cx.execute('UPDATE inventario SET stock_actual = stock_actual + ? WHERE id_producto = ?', [datos.stockInicial, r.insertId]);
    }
    return r.insertId;
  });
  return obtenerProducto(id);
}

/** AD22 Editar producto. HU-010. No toca el stock (RN-15). */
export async function editarProducto(id, datos) {
  await obtenerProducto(id);
  await transaccion(async (cx) => {
    await validarReferencias(cx, datos, id);
    await cx.execute(
      `UPDATE producto SET id_categoria = ?, nombre = ?, descripcion = ?, precio = ?, fecha_ingreso = ?,
              vida_util_estimada_dias = ? WHERE id_producto = ?`,
      [datos.idCategoria, datos.nombre, datos.descripcion, datos.precio, datos.fechaIngreso, datos.vidaUtilDias, id],
    );
    await guardarOcasiones(cx, id, datos.ocasiones);
  });
  return obtenerProducto(id);
}

/** AD25 Desactivar o reactivar. HU-011: no borra historial ni movimientos (RN-16). */
export async function cambiarEstadoProducto(id, { estado }) {
  await obtenerProducto(id);
  await consultar('UPDATE producto SET estado = ? WHERE id_producto = ?', [estado, id]);
  return obtenerProducto(id);
}

// ---------------------------------------------------------------------------
// Categorías y ocasiones: HU-012 (RN-17 / RN-40)
// ---------------------------------------------------------------------------

const TABLAS = {
  categoria: {
    tabla: 'categoria',
    id: 'id_categoria',
    conteo: 'SELECT COUNT(*) FROM producto p WHERE p.id_categoria = t.id_categoria',
    singular: 'categoría',
  },
  ocasion: {
    tabla: 'ocasion',
    id: 'id_ocasion',
    conteo: 'SELECT COUNT(*) FROM producto_ocasion po WHERE po.id_ocasion = t.id_ocasion',
    singular: 'ocasión',
  },
};

export function servicioEtiquetas(tipo) {
  const t = TABLAS[tipo];

  async function obtener(id) {
    const fila = await consultarUno(
      `SELECT t.${t.id} AS id, t.nombre, t.estado, (${t.conteo}) AS productos FROM ${t.tabla} t WHERE t.${t.id} = ?`,
      [id],
    );
    if (!fila) throw errores.noEncontrado(`La ${t.singular} no existe.`);
    return fila;
  }

  async function nombreLibre(nombre, excepto = 0) {
    // La collation ai_ci hace que «Cumpleaños» y «cumpleanos» cuenten como el mismo nombre.
    const fila = await consultarUno(`SELECT 1 AS hay FROM ${t.tabla} WHERE nombre = ? AND ${t.id} <> ?`, [nombre, excepto]);
    if (fila) {
      // AD28 Categoría duplicada.
      throw errores.conflicto(`Ya existe una ${t.singular} con ese nombre.`, [
        { campo: 'nombre', mensaje: `Ya existe una ${t.singular} con ese nombre.` },
      ]);
    }
  }

  return {
    listar: () =>
      consultar(`SELECT t.${t.id} AS id, t.nombre, t.estado, (${t.conteo}) AS productos FROM ${t.tabla} t ORDER BY t.nombre`),
    obtener,
    async crear({ nombre }) {
      await nombreLibre(nombre);
      const [r] = await pool.execute(
        `INSERT INTO ${t.tabla} (nombre, estado) VALUES (?, 'ACTIVA')`,
        [nombre],
      );
      return obtener(r.insertId);
    },
    async renombrar(id, { nombre }) {
      await obtener(id);
      await nombreLibre(nombre, id);
      await consultar(`UPDATE ${t.tabla} SET nombre = ? WHERE ${t.id} = ?`, [nombre, id]);
      return obtener(id);
    },
    /** Se desactivan, no se borran: los productos conservan su categoría (RN-16 / RN-39). */
    async cambiarEstado(id, { estado }) {
      await obtener(id);
      await consultar(`UPDATE ${t.tabla} SET estado = ? WHERE ${t.id} = ?`, [estado, id]);
      return obtener(id);
    },
  };
}
