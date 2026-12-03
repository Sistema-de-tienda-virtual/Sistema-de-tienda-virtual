import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

/**
 * Tokens de sesión (JWT).
 *
 * RN-32: cerrar sesión invalida el token en el servidor. Como el JWT no se
 * puede "borrar", cada token lleva un identificador único (jti) y al cerrar
 * sesión ese jti se guarda en una lista de revocados hasta que el token vence.
 *
 * Limitación conocida: la lista vive en memoria; si el servidor se reinicia se
 * pierde. Para el MVP es suficiente porque los tokens vencen (JWT_EXPIRA_EN).
 * Si se necesita persistirla, se propone una tabla en un script 04-... aparte.
 */
const revocados = new Map(); // jti -> fecha de vencimiento en ms

export function firmarToken(usuario) {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ sub: String(usuario.id), roles: usuario.roles }, config.jwt.secreto, {
    expiresIn: config.jwt.expiraEn,
    jwtid: jti,
  });
  return token;
}

/** Verifica firma, vigencia y que no esté revocado. Lanza error de jsonwebtoken si no es válido. */
export function verificarToken(token) {
  const datos = jwt.verify(token, config.jwt.secreto);
  if (revocados.has(datos.jti)) {
    const error = new Error('Token revocado');
    error.name = 'TokenRevocado';
    throw error;
  }
  return datos;
}

export function revocarToken(datos) {
  revocados.set(datos.jti, datos.exp * 1000);
}

// Limpieza periódica de los revocados que ya vencieron.
const limpieza = setInterval(() => {
  const ahora = Date.now();
  for (const [jti, vence] of revocados) if (vence <= ahora) revocados.delete(jti);
}, 10 * 60 * 1000);
limpieza.unref();
