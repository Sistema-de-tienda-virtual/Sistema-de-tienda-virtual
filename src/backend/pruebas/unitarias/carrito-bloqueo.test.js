import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCartRepository } from '../../src/modulos/carrito/repositorio.js';

function preparar({ lock = 1, liberar = 1, falloCommit, falloRollback } = {}) {
  const pasos = [];
  const conexion = {
    async execute(sql, parametros) {
      assert.deepEqual(parametros, ['42']);
      if (sql.sql.includes('GET_LOCK')) {
        pasos.push('bloquear');
        return [[{ status: lock }]];
      }
      assert.match(sql.sql, /RELEASE_LOCK/);
      pasos.push('desbloquear');
      return [[{ status: liberar }]];
    },
    async beginTransaction() {
      pasos.push('iniciar');
    },
    async commit() {
      pasos.push('commit');
      if (falloCommit) throw new Error('commit incierto');
    },
    async rollback() {
      pasos.push('rollback');
      if (falloRollback) throw new Error('rollback incierto');
    },
    release() {
      pasos.push('liberar');
    },
    destroy() {
      pasos.push('descartar');
    },
  };
  return {
    pasos,
    repo: createCartRepository({
      async getConnection() {
        pasos.push('conectar');
        return conexion;
      },
    }),
  };
}

test('ejecuta toda la escritura bajo un bloqueo y libera una sola conexión', async () => {
  const { repo, pasos } = preparar();
  assert.equal(
    await repo.transaction('42', () => {
      pasos.push('escribir');
      return 'ok';
    }),
    'ok',
  );
  assert.deepEqual(pasos, [
    'conectar',
    'bloquear',
    'iniciar',
    'escribir',
    'commit',
    'desbloquear',
    'liberar',
  ]);
});

test('hace rollback y desbloquea ante un deadlock', async () => {
  const { repo, pasos } = preparar();
  await assert.rejects(
    repo.transaction('42', () => {
      throw Object.assign(new Error('detalle interno'), {
        code: 'ER_LOCK_DEADLOCK',
      });
    }),
    { codigo: 'CARRITO_OCUPADO' },
  );
  assert.deepEqual(pasos, [
    'conectar',
    'bloquear',
    'iniciar',
    'rollback',
    'desbloquear',
    'liberar',
  ]);
});

test('tiempo de espera del bloqueo libera la conexión sin escribir', async () => {
  const { repo, pasos } = preparar({ lock: 0 });
  await assert.rejects(
    repo.transaction('42', () => assert.fail()),
    { codigo: 'CARRITO_OCUPADO' },
  );
  assert.deepEqual(pasos, ['conectar', 'bloquear', 'liberar']);
});

for (const [fallo, opciones, esperado] of [
  [
    'liberación',
    { liberar: 0 },
    ['conectar', 'bloquear', 'iniciar', 'commit', 'desbloquear', 'descartar'],
  ],
  [
    'commit',
    { falloCommit: true },
    ['conectar', 'bloquear', 'iniciar', 'commit', 'rollback', 'descartar'],
  ],
  [
    'rollback',
    { falloRollback: true },
    ['conectar', 'bloquear', 'iniciar', 'rollback', 'descartar'],
  ],
]) {
  test('descarta una conexión con ' + fallo + ' incierto', async () => {
    const { repo, pasos } = preparar(opciones);
    const operacion = repo.transaction('42', () => {
      if (opciones.falloRollback) throw new Error('escritura fallida');
    });
    if (fallo === 'liberación') await operacion;
    else await assert.rejects(operacion, { codigo: 'SERVICIO_NO_DISPONIBLE' });
    assert.deepEqual(pasos, esperado);
  });
}
