import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cambiarEstado, filtrosEntregas } from '../../src/modulos/entregas/esquemas.js';

test('HU-035: la vista por defecto son las entregas activas', () => {
  assert.deepEqual(filtrosEntregas.parse({}), { vista: 'activas' });
  assert.deepEqual(filtrosEntregas.parse({ vista: 'historial' }), { vista: 'historial' });
  assert.equal(filtrosEntregas.safeParse({ vista: 'todas' }).success, false);
});

test('HU-036: el repartidor solo marca En camino o Entregado', () => {
  assert.equal(cambiarEstado.safeParse({ estado: 'EN_CAMINO' }).success, true);
  assert.equal(cambiarEstado.safeParse({ estado: 'ENTREGADO' }).success, true);
  const mensaje = (cuerpo) => cambiarEstado.safeParse(cuerpo).error.issues[0].message;
  assert.equal(mensaje({}), 'El estado es obligatorio.');
  for (const estado of ['CANCELADO', 'CONFIRMADO', 'EN_PREPARACION']) {
    assert.equal(mensaje({ estado }), 'Solo puedes marcar «En camino» o «Entregado».', estado);
  }
});
