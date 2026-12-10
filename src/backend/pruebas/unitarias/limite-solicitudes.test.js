import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test, beforeEach } from 'node:test';
import { limitePorIp, reiniciarLimites, textoEspera } from '../../src/middlewares/limite-solicitudes.js';

/** Simula una solicitud: corre el middleware y, si deja pasar, "responde" con `estado`. */
function solicitar(middleware, { ip = '10.0.0.1', estado = 401 } = {}) {
  const res = new EventEmitter();
  res.cabeceras = {};
  res.set = (k, v) => { res.cabeceras[k] = v; };
  let error;
  let paso = false;
  middleware({ ip }, res, (e) => { error = e; paso = !e; });
  if (paso) { res.statusCode = estado; res.emit('finish'); }
  return { paso, error, res };
}

const crear = (extra = {}) =>
  limitePorIp({ nombre: 'prueba', maximo: 3, ventanaMs: 60_000, mensaje: (s) => `espera ${s}`, ...extra });

beforeEach(() => reiniciarLimites());

test('deja pasar hasta el máximo y luego responde 429 con Retry-After', () => {
  const m = crear();
  for (let i = 0; i < 3; i++) assert.equal(solicitar(m).paso, true);
  const { paso, error, res } = solicitar(m);
  assert.equal(paso, false);
  assert.equal(error.estado, 429);
  assert.equal(error.codigo, 'DEMASIADAS_SOLICITUDES');
  assert.ok(Number(res.cabeceras['Retry-After']) > 0);
});

test('cada IP tiene su propio contador', () => {
  const m = crear();
  for (let i = 0; i < 3; i++) solicitar(m, { ip: '10.0.0.1' });
  assert.equal(solicitar(m, { ip: '10.0.0.1' }).paso, false);
  assert.equal(solicitar(m, { ip: '10.0.0.2' }).paso, true);
});

test('con `cuenta` solo suman las respuestas elegidas (p. ej. inicios fallidos)', () => {
  const m = crear({ cuenta: (estado) => estado === 401 });
  for (let i = 0; i < 10; i++) assert.equal(solicitar(m, { estado: 200 }).paso, true, 'Los exitosos no suman');
  for (let i = 0; i < 3; i++) solicitar(m, { estado: 401 });
  assert.equal(solicitar(m).paso, false);
});

test('los contadores de rutas distintas no se mezclan', () => {
  const a = crear({ nombre: 'a' });
  const b = crear({ nombre: 'b' });
  for (let i = 0; i < 3; i++) solicitar(a);
  assert.equal(solicitar(a).paso, false);
  assert.equal(solicitar(b).paso, true);
});

test('la ventana vence y vuelve a permitir', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const m = crear();
  for (let i = 0; i < 3; i++) solicitar(m);
  assert.equal(solicitar(m).paso, false);
  t.mock.timers.tick(60_001);
  assert.equal(solicitar(m).paso, true);
});

test('textoEspera redondea a minutos', () => {
  assert.equal(textoEspera(5), '1 minuto');
  assert.equal(textoEspera(61), '2 minutos');
  assert.equal(textoEspera(900), '15 minutos');
});
