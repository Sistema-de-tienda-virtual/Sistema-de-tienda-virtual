import mysql from 'mysql2/promise';
import { config } from './env.js';

/**
 * Pool único de conexiones a MySQL. Todos los módulos lo importan desde aquí;
 * nadie abre conexiones por su cuenta.
 */
export const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.puerto,
  user: config.db.usuario,
  password: config.db.contrasena,
  database: config.db.nombre,
  waitForConnections: true,
  connectionLimit: 10,
  // Las fechas DATE/DATETIME se devuelven como texto para no desplazarlas de zona horaria.
  dateStrings: true,
  // DECIMAL se devuelve como número (precios, totales).
  decimalNumbers: true,
  charset: 'utf8mb4',
});

/** Ejecuta una consulta con parámetros y devuelve las filas. */
export async function consultar(sql, parametros = []) {
  const [filas] = await pool.execute(sql, parametros);
  return filas;
}

/** Devuelve la primera fila o null. */
export async function consultarUno(sql, parametros = []) {
  const filas = await consultar(sql, parametros);
  return filas[0] ?? null;
}

/**
 * Ejecuta `trabajo(conexion)` dentro de una transacción. Si algo falla se hace
 * ROLLBACK y no se guarda nada (sección 6 del plan: confirmar el pedido).
 */
export async function transaccion(trabajo) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await trabajo(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

export async function verificarConexion() {
  await consultar('SELECT 1');
}
