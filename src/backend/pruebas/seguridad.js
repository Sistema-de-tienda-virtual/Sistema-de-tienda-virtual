/**
 * Pruebas defensivas D-01 a D-14 (límites, inyección, validación, sesión, cabeceras y carga)
 * contra la API local en ejecución. Solo localhost y solo cuentas temporales *@prueba.test,
 * que se borran al final. Uso: npm run prueba:seguridad   (con `npm run dev` corriendo)
 *
 * Activa el límite por IP de inicio de sesión y de recuperación: después de correrlo, esta
 * máquina espera 1 minuto para iniciar sesión con errores y hasta 1 hora para pedir enlaces.
 * Resultados registrados en docs/fase-6-desarrollo/PRUEBAS-SEGURIDAD.md.
 */
import fs from 'node:fs';
import { pool as db } from '../src/config/db.js';
import { config } from '../src/config/env.js';

const API = process.env.API_URL ?? `http://localhost:${config.puerto}/api`;
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(API)) throw new Error('Solo se permite correr contra localhost.');
const sello = Date.now();
const tmp = (n) => `seg.${n}.${sello}@prueba.test`;
const CLAVE = 'Segura123!x';
async function pedir(metodo, ruta, { cuerpo, crudo, token } = {}) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = 'Bearer ' + token;
  const r = await fetch(API + ruta, { method: metodo, headers: h, body: crudo ?? (cuerpo ? JSON.stringify(cuerpo) : undefined) });
  const t = await r.text();
  let c = null; try { c = JSON.parse(t); } catch { c = t; }
  return { estado: r.status, cuerpo: c, cab: r.headers };
}
const registrar = (correo, extra = {}) => pedir('POST', '/auth/registro', { cuerpo: { nombre: 'Prueba Seguridad', correo, contrasena: CLAVE, confirmacion: CLAVE, ...extra } });
const out = [];
const log = (id, txt) => { out.push(`${id}: ${txt}`); console.log(`${id}: ${txt}`); };

// D-01
await registrar(tmp('d01'));
const d01 = [];
for (let i = 1; i <= 6; i++) { const r = await pedir('POST', '/auth/login', { cuerpo: { correo: tmp('d01'), contrasena: 'Mala' + i } }); d01.push(`${r.estado} ${r.cuerpo?.error?.codigo}`); }
const okBloq = await pedir('POST', '/auth/login', { cuerpo: { correo: tmp('d01'), contrasena: CLAVE } });
const [[u01]] = await db.query('SELECT estado, bloqueado_hasta, TIMESTAMPDIFF(MINUTE, NOW(), bloqueado_hasta) m FROM usuario WHERE correo=?', [tmp('d01')]);
log('D-01', `intentos=[${d01.join(' | ')}]; login correcto bloqueado=${okBloq.estado}; BD estado=${u01.estado} minutos=${u01.m}`);
// D-02
const d02 = {};
const t0 = Date.now();
for (let i = 1; i <= 25; i++) { const r = await pedir('POST', '/auth/login', { cuerpo: { correo: `noexiste${i}.${sello}@prueba.test`, contrasena: 'Password123!' } }); d02[r.estado] = (d02[r.estado] ?? 0) + 1; }
log('D-02', `25 correos distintos desde la misma IP → ${JSON.stringify(d02)} en ${Date.now() - t0} ms`);
// D-03
const d03 = {};
for (let i = 1; i <= 7; i++) { const r = await pedir('POST', '/auth/recuperar', { cuerpo: { correo: tmp('d01') } }); d03[r.estado] = (d03[r.estado] ?? 0) + 1; }
const [[c03]] = await db.query('SELECT COUNT(*) n FROM recuperacion_contrasena r JOIN usuario u USING(id_usuario) WHERE u.correo=?', [tmp('d01')]);
log('D-03', `7 solicitudes misma cuenta → ${JSON.stringify(d03)}; enlaces creados en BD=${c03.n}`);
// D-04
const d04 = {};
for (let i = 1; i <= 25; i++) { const r = await pedir('POST', '/auth/recuperar', { cuerpo: { correo: `variante${i}.${sello}@prueba.test` } }); d04[r.estado] = (d04[r.estado] ?? 0) + 1; }
const noexiste = await pedir('POST', '/auth/recuperar', { cuerpo: { correo: `nadie.${sello}@prueba.test` } });
log('D-04', `25 solicitudes misma IP → ${JSON.stringify(d04)}; respuesta correo inexistente vs existente igual=${JSON.stringify(noexiste.cuerpo) === JSON.stringify((await pedir('POST', '/auth/recuperar', { cuerpo: { correo: tmp('d01') } })).cuerpo)}`);
// D-05
const [[r05]] = await db.query('SELECT token FROM recuperacion_contrasena r JOIN usuario u USING(id_usuario) WHERE u.correo=? ORDER BY id_recuperacion DESC LIMIT 1', [tmp('d01')]);
const d05 = await pedir('GET', '/auth/recuperar/' + '0'.repeat(64));
log('D-05', `token en BD es hash sha256 (64 hex)=${/^[0-9a-f]{64}$/.test(r05?.token ?? '')}; token falso → ${d05.estado}`);
// D-07
const payloads = ["' OR '1'='1", "'; DROP TABLE usuario; --", "admin'--", "1' UNION SELECT NULL,NULL,NULL--"];
const d07 = [];
for (const p of payloads) {
  d07.push((await pedir('POST', '/auth/login', { cuerpo: { correo: p, contrasena: p } })).estado);
  d07.push((await pedir('GET', '/productos?busqueda=' + encodeURIComponent(p))).estado);
  d07.push((await pedir('POST', '/auth/login', { cuerpo: { correo: `a${encodeURIComponent('')}@b.co' OR '1'='1`, contrasena: p } })).estado);
}
log('D-07', `estados=${JSON.stringify(d07)}; ¿algún 500?=${d07.includes(500)}`);
// Espera a que venza la ventana del límite por IP que activaron D-01, D-02 y D-07.
await new Promise((r) => setTimeout(r, 61_000));
// D-08
const x = await registrar(tmp('d08')).then(() => pedir('POST', '/auth/registro', { cuerpo: { nombre: "<script>alert('xss')</script>", correo: tmp('d08b'), contrasena: CLAVE, confirmacion: CLAVE } }));
log('D-08', `registro con <script> → ${x.estado}; el frontend no usa dangerouslySetInnerHTML (React escapa)`);
// D-09
log('D-09', `sin cookies: la API usa token Bearer; logout sin token → ${(await pedir('POST', '/auth/logout')).estado}`);
// D-10
const cli = await pedir('POST', '/auth/login', { cuerpo: { correo: tmp('d08'), contrasena: CLAVE } });
const [[ajeno]] = await db.query("SELECT MAX(p.id_pedido) id FROM pedido p JOIN usuario u ON u.id_usuario=p.id_usuario WHERE u.correo='cliente@aromaderosas.com'");
const d10 = await pedir('GET', '/pedidos/' + ajeno.id, { token: cli.cuerpo.token });
const d10b = await pedir('GET', '/admin/pedidos', { token: cli.cuerpo.token });
log('D-10', `pedido ajeno → ${d10.estado} ${d10.cuerpo?.error?.codigo}; datos expuestos=${!!d10.cuerpo?.codigo}; ruta admin con token cliente → ${d10b.estado}`);
// D-11
const m = await registrar(tmp('d11'), { rol: 'ADMINISTRADOR', roles: ['ADMINISTRADOR'], estado: 'ACTIVO' });
const [roles11] = await db.query('SELECT r.nombre FROM usuario u JOIN usuario_rol ur USING(id_usuario) JOIN rol r USING(id_rol) WHERE u.correo=?', [tmp('d11')]).catch(() => [[{ nombre: '?' }]]);
log('D-11', `registro con rol=ADMINISTRADOR → ${m.estado}; roles en BD=${roles11.map((r) => r.nombre).join(',') || 'ninguno'}`);
// D-12
const casos = {
  'contraseña 83 bytes': { nombre: 'A', correo: tmp('l1'), contrasena: 'A1!' + 'x'.repeat(80), confirmacion: 'A1!' + 'x'.repeat(80) },
  'correo 130': { nombre: 'A', correo: 'a'.repeat(120) + '@prueba.test', contrasena: CLAVE, confirmacion: CLAVE },
  'nombre 10.000': { nombre: 'n'.repeat(10000), correo: tmp('l3'), contrasena: CLAVE, confirmacion: CLAVE },
  'contraseñas distintas': { nombre: 'A', correo: tmp('l4'), contrasena: CLAVE, confirmacion: CLAVE + 'z' },
  'unicode/emoji': { nombre: 'José 😀', correo: tmp('l5'), contrasena: CLAVE, confirmacion: CLAVE },
  'vacío': {},
  'tipos raros': { nombre: 123, correo: ['x'], contrasena: null },
};
const d12 = [];
for (const [k, c] of Object.entries(casos)) d12.push(`${k}=${(await pedir('POST', '/auth/registro', { cuerpo: c })).estado}`);
d12.push(`duplicado=${(await registrar(tmp('d11'))).estado}`);
d12.push(`JSON roto=${(await pedir('POST', '/auth/login', { crudo: '{"correo":' })).estado}`);
d12.push(`cuerpo 200KB=${(await pedir('POST', '/auth/login', { crudo: JSON.stringify({ correo: 'x'.repeat(200000) }) })).estado}`);
d12.push(`id no numérico=${(await pedir('GET', '/productos/abc')).estado}`);
d12.push(`ruta inexistente=${(await pedir('GET', '/no-existe')).estado}`);
const [[emoji]] = await db.query('SELECT nombre FROM usuario WHERE correo=?', [tmp('l5')]);
log('D-12', d12.join('; ') + `; emoji guardado="${emoji?.nombre}"`);
// D-13
const s = await pedir('POST', '/auth/login', { cuerpo: { correo: tmp('d08'), contrasena: CLAVE } });
const antes = await pedir('GET', '/usuarios/me', { token: s.cuerpo.token });
await pedir('POST', '/auth/logout', { token: s.cuerpo.token });
const despues = await pedir('GET', '/usuarios/me', { token: s.cuerpo.token });
const falso = await pedir('GET', '/usuarios/me', { token: s.cuerpo.token.slice(0, -3) + 'abc' });
const sesiones = []; for (let i = 0; i < 4; i++) sesiones.push((await pedir('POST', '/auth/login', { cuerpo: { correo: tmp('d08'), contrasena: CLAVE } })).cuerpo.token);
const primera = await pedir('GET', '/usuarios/me', { token: sesiones[0] });
log('D-13', `token antes de logout=${antes.estado}, después=${despues.estado}, firma alterada=${falso.estado}; 4 sesiones: la 1.ª sigue válida=${primera.estado === 200}; Set-Cookie=${s.cab.get('set-cookie') ?? 'ninguna'}`);
// D-14
const h = (await pedir('GET', '/salud')).cab;
const cabs = ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'strict-transport-security', 'x-powered-by', 'access-control-allow-origin'];
log('D-14', cabs.map((c) => `${c}=${h.get(c) ?? 'AUSENTE'}`).join('; '));
// D-06
async function carga(conc, segundos, ruta) {
  const lat = []; let err = 0; const fin = Date.now() + segundos * 1000;
  await Promise.all(Array.from({ length: conc }, async () => {
    while (Date.now() < fin) { const t = performance.now(); try { const r = await fetch(API + ruta); await r.arrayBuffer(); if (r.status >= 500 || r.status === 429) err++; } catch { err++; } lat.push(performance.now() - t); }
  }));
  lat.sort((a, b) => a - b); const p = (q) => Math.round(lat[Math.min(lat.length - 1, Math.floor(q * lat.length))]);
  return `c=${conc}: ${lat.length} pet, p50=${p(0.5)}ms p95=${p(0.95)}ms p99=${p(0.99)}ms errores=${(100 * err / lat.length).toFixed(1)}%`;
}
for (const c of [10, 50, 100]) log('D-06', 'GET /productos ' + await carga(c, 10, '/productos'));

// Limpieza de cuentas temporales
const [us] = await db.query("SELECT id_usuario id FROM usuario WHERE correo LIKE 'seg.%@prueba.test' OR correo = ?", ['a'.repeat(120) + '@prueba.test']);
const ids = us.map((u) => u.id);
if (ids.length) {
  for (const t of ['recuperacion_contrasena', 'usuario_rol', 'carrito_item', 'carrito']) await db.query(`DELETE FROM ${t} WHERE id_usuario IN (?)`, [ids]).catch(() => {});
  await db.query('DELETE FROM usuario WHERE id_usuario IN (?)', [ids]).catch((e) => console.log('limpieza:', e.message));
}
const [[quedan]] = await db.query("SELECT COUNT(*) n FROM usuario WHERE correo LIKE '%@prueba.test'");
console.log('cuentas temporales restantes:', quedan.n);
if (process.argv[2]) fs.writeFileSync(process.argv[2], out.join('\n'));
await db.end();
