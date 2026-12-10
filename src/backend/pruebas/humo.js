/**
 * Prueba de humo de la API contra la base de datos real (Docker).
 * Levanta la app en un puerto libre, recorre los flujos y muestra el resultado.
 *
 * Requisitos: contenedor MySQL arriba (docker compose up -d) y .env configurado.
 * Uso: npm run prueba:humo
 */
import assert from 'node:assert/strict';
import { crearApp } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { flujos } from './flujos/index.js';

if (!process.env.DEMO_CONTRASENA) {
  console.error('Falta DEMO_CONTRASENA en el .env: es la contraseña que puso npm run db:usuarios-demo.');
  process.exit(1);
}

const servidor = crearApp().listen(0);
const base = `http://localhost:${servidor.address().port}/api`;

/** Hace una petición y devuelve { estado, cuerpo }. */
export async function pedir(metodo, ruta, { cuerpo, crudo, token } = {}) {
  const cabeceras = { 'Content-Type': 'application/json' };
  if (token) cabeceras.Authorization = `Bearer ${token}`;
  const body = crudo ?? (cuerpo ? JSON.stringify(cuerpo) : undefined);
  const r = await fetch(base + ruta, { method: metodo, headers: cabeceras, body });
  const texto = await r.text();
  return { estado: r.status, cuerpo: texto ? JSON.parse(texto) : null, cabeceras: r.headers };
}

let fallos = 0;
for (const [nombre, pasos] of flujos) {
  console.log(`\n${nombre}`);
  const contexto = {};
  for (const [descripcion, paso] of pasos) {
    try {
      await paso({ pedir, assert, contexto, pool });
      console.log(`  [ok] ${descripcion}`);
    } catch (error) {
      fallos++;
      console.log(`  [falla] ${descripcion}\n    ${error.message.split('\n').join('\n    ')}`);
    }
  }
}

servidor.closeAllConnections();
await new Promise((listo) => servidor.close(listo));
await pool.end();
console.log(fallos ? `\n${fallos} paso(s) fallaron.` : '\nTodos los pasos pasaron.');
process.exitCode = fallos ? 1 : 0;
