import { ahoraLocal } from '../../src/modulos/pedidos/franjas.js';

const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });

/** Fecha AAAA-MM-DD dentro de `dias` días. */
function enDias(dias) {
  const momento = new Date();
  momento.setDate(momento.getDate() + dias);
  return ahoraLocal(momento).fecha;
}

// Fecha lejana para que los pedidos de prueba no choquen con los de 02-datos-prueba.sql.
const fechaPrueba = enDias(400);

export default [
  'Pedidos: zonas y franjas de entrega (HU-023, HU-024)',
  [
    ['solo el cliente consulta zonas y franjas', async ({ pedir, assert, contexto }) => {
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      const repartidor = await login(pedir, 'repartidor@aromaderosas.com');
      assert.equal(cliente.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      contexto.cliente = cliente.cuerpo.token;
      contexto.idCliente = cliente.cuerpo.usuario.id;
      assert.equal((await pedir('GET', '/zonas')).estado, 401);
      assert.equal((await pedir('GET', '/zonas', { token: repartidor.cuerpo.token })).estado, 403);
      assert.equal((await pedir('GET', `/franjas?fecha=${fechaPrueba}`, { token: repartidor.cuerpo.token })).estado, 403);
    }],
    ['HU-023 lista solo las zonas activas (RN-23)', async ({ pedir, assert, pool, contexto }) => {
      const r = await pedir('GET', '/zonas', { token: contexto.cliente });
      assert.equal(r.estado, 200);
      const [activas] = await pool.query("SELECT id_zona AS id, nombre FROM zona WHERE estado = 'ACTIVA' ORDER BY nombre");
      assert.deepEqual(r.cuerpo, activas);
      assert.ok(r.cuerpo.length > 0, 'Debe haber al menos una zona activa en 02-datos-prueba.sql');
    }],
    ['HU-024 CA-2 rechaza una fecha pasada, inválida o ausente', async ({ pedir, assert, contexto }) => {
      for (const consulta of ['?fecha=2000-01-01', '?fecha=2026-02-30', '?fecha=manana', '']) {
        const r = await pedir('GET', `/franjas${consulta}`, { token: contexto.cliente });
        assert.equal(r.estado, 400, consulta);
        assert.equal(r.cuerpo.error.codigo, 'VALIDACION');
        assert.equal(r.cuerpo.error.detalles[0].campo, 'fecha');
      }
    }],
    ['HU-024 CA-1 lista las franjas activas con su cupo', async ({ pedir, assert, pool, contexto }) => {
      const r = await pedir('GET', `/franjas?fecha=${fechaPrueba}`, { token: contexto.cliente });
      assert.equal(r.estado, 200);
      const [activas] = await pool.query("SELECT id_franja_horaria AS id FROM franja_horaria WHERE estado = 'ACTIVA' ORDER BY hora_inicio");
      assert.deepEqual(r.cuerpo.map((f) => f.id), activas.map((f) => f.id));
      for (const franja of r.cuerpo) {
        assert.equal(franja.ocupados, 0);
        assert.equal(franja.disponibles, franja.cupoMaximo);
        assert.equal(franja.disponible, true);
        assert.match(franja.horaInicio, /^\d{2}:\d{2}:\d{2}$/);
      }
      contexto.franja = r.cuerpo[0];
    }],
    ['HU-024 CA-3 una franja llena aparece "Sin cupo" y los cancelados no cuentan (RN-24)', async ({ pedir, assert, pool, contexto }) => {
      const { id, cupoMaximo } = contexto.franja;
      const insertar = (estado) => pool.execute(
        `INSERT INTO pedido (id_usuario, id_franja_horaria, nombre_comprador, nombre_destinatario, fecha_entrega, estado, total)
         VALUES (?, ?, 'Prueba de humo', 'Prueba de humo', ?, ?, 0)`,
        [contexto.idCliente, id, fechaPrueba, estado],
      );
      try {
        for (let i = 0; i < cupoMaximo; i++) await insertar('CONFIRMADO');
        await insertar('CANCELADO');
        const r = await pedir('GET', `/franjas?fecha=${fechaPrueba}`, { token: contexto.cliente });
        const llena = r.cuerpo.find((f) => f.id === id);
        assert.deepEqual(
          { ocupados: llena.ocupados, disponibles: llena.disponibles, disponible: llena.disponible, motivo: llena.motivo },
          { ocupados: cupoMaximo, disponibles: 0, disponible: false, motivo: 'SIN_CUPO' },
        );
        assert.ok(r.cuerpo.some((f) => f.id !== id && f.disponible), 'Las otras franjas del día siguen disponibles');
      } finally {
        await pool.execute("DELETE FROM pedido WHERE fecha_entrega = ? AND nombre_comprador = 'Prueba de humo'", [fechaPrueba]);
      }
    }],
  ],
];
