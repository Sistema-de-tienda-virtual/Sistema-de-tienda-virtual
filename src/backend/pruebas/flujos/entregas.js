const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });
const sello = `Humo entregas ${Date.now()}`;

/** Pedido con dirección e ítem, asignado a un repartidor (la asignación real es HU-034). */
async function crearPedido(pool, { idCliente, idRepartidor, estado, fecha = '2099-06-01' }) {
  const [r] = await pool.execute(
    `INSERT INTO pedido (id_usuario, id_repartidor, id_franja_horaria, nombre_comprador, nombre_destinatario, fecha_entrega, estado, total)
     VALUES (?, ?, (SELECT MIN(id_franja_horaria) FROM franja_horaria), ?, 'Margarita Destino', ?, ?, 0)`,
    [idCliente, idRepartidor, sello, fecha, estado],
  );
  await pool.execute(
    `INSERT INTO direccion_entrega (id_pedido, id_zona, direccion, barrio, ciudad, referencia)
     VALUES (?, (SELECT MIN(id_zona) FROM zona), 'Carrera 5 # 10-20', 'Altico', 'Neiva', 'Casa azul')`,
    [r.insertId],
  );
  await pool.execute(
    'INSERT INTO item_pedido (id_pedido, id_producto, cantidad, precio_unitario) VALUES (?, (SELECT MIN(id_producto) FROM producto), 2, 1000)',
    [r.insertId],
  );
  return r.insertId;
}

const marcar = (pedir, token, id, estado) => pedir('PUT', `/repartidor/entregas/${id}/estado`, { token, cuerpo: { estado } });

export default [
  'Entregas del repartidor (HU-035, HU-036)',
  [
    ['solo el repartidor entra y ve únicamente lo suyo (RN-26)', async ({ pedir, assert, pool, contexto }) => {
      const repartidor = await login(pedir, 'repartidor@aromaderosas.com');
      const equipo = await login(pedir, 'equipo@aromaderosas.com');
      const admin = await login(pedir, 'admin@aromaderosas.com');
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      assert.equal(repartidor.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      Object.assign(contexto, { repartidor: repartidor.cuerpo.token, otro: equipo.cuerpo.token });
      const idCliente = cliente.cuerpo.usuario.id;
      const idRepartidor = repartidor.cuerpo.usuario.id;
      contexto.preparacion = await crearPedido(pool, { idCliente, idRepartidor, estado: 'EN_PREPARACION', fecha: '2099-06-02' });
      contexto.camino = await crearPedido(pool, { idCliente, idRepartidor, estado: 'EN_CAMINO', fecha: '2099-06-01' });
      contexto.ajeno = await crearPedido(pool, { idCliente, idRepartidor: equipo.cuerpo.usuario.id, estado: 'EN_PREPARACION' });
      assert.equal((await pedir('GET', '/repartidor/entregas', { token: admin.cuerpo.token })).estado, 403);
      assert.equal((await pedir('GET', '/repartidor/entregas')).estado, 401);
    }],
    ['HU-035 CA-1 lista las entregas activas en el orden de entrega', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', '/repartidor/entregas', { token: contexto.repartidor });
      assert.equal(r.estado, 200);
      const mias = r.cuerpo.filter((e) => [contexto.preparacion, contexto.camino].includes(e.id));
      assert.deepEqual(mias.map((e) => e.id), [contexto.camino, contexto.preparacion], 'Primero la fecha más cercana');
      assert.ok(!r.cuerpo.some((e) => e.id === contexto.ajeno), 'HU-035 CA-3: no ve pedidos de otro repartidor');
      const e = mias[0];
      assert.equal(e.destinatario, 'Margarita Destino');
      assert.equal(e.entrega.direccion, 'Carrera 5 # 10-20');
      assert.match(e.horaInicio, /^\d{2}:\d{2}:\d{2}$/);
      assert.equal(e.estado, 'EN_CAMINO');
      assert.equal(e.correoCliente, undefined, 'No expone datos de la cuenta del cliente');
    }],
    ['D03 detalle con productos; el de otro repartidor responde 404', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/repartidor/entregas/${contexto.preparacion}`, { token: contexto.repartidor });
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.items[0].cantidad, 2);
      assert.equal((await pedir('GET', `/repartidor/entregas/${contexto.ajeno}`, { token: contexto.repartidor })).estado, 404);
    }],
    ['HU-036 CA-3 no actualiza un pedido asignado a otro', async ({ pedir, assert, contexto }) => {
      const r = await marcar(pedir, contexto.repartidor, contexto.ajeno, 'EN_CAMINO');
      assert.equal(r.estado, 404);
    }],
    ['HU-036 valida el estado y no salta el ciclo', async ({ pedir, assert, contexto }) => {
      const cancelar = await marcar(pedir, contexto.repartidor, contexto.preparacion, 'CANCELADO');
      assert.equal(cancelar.estado, 400);
      const salto = await marcar(pedir, contexto.repartidor, contexto.preparacion, 'ENTREGADO');
      assert.equal(salto.estado, 422);
      assert.match(salto.cuerpo.error.mensaje, /solo avanza/);
    }],
    ['HU-036 CA-1 marca En camino y CA-2 Entregado con fecha real (RN-27)', async ({ pedir, assert, contexto }) => {
      const camino = await marcar(pedir, contexto.repartidor, contexto.preparacion, 'EN_CAMINO');
      assert.equal(camino.estado, 200);
      assert.equal(camino.cuerpo.estado, 'EN_CAMINO');
      const entregado = await marcar(pedir, contexto.repartidor, contexto.preparacion, 'ENTREGADO');
      assert.equal(entregado.cuerpo.estado, 'ENTREGADO');
      assert.match(entregado.cuerpo.fechaHoraEntregaReal, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    }],
    ['D04 el historial muestra lo entregado y ya no está en activas', async ({ pedir, assert, contexto }) => {
      const historial = await pedir('GET', '/repartidor/entregas?vista=historial', { token: contexto.repartidor });
      assert.ok(historial.cuerpo.some((e) => e.id === contexto.preparacion));
      const activas = await pedir('GET', '/repartidor/entregas', { token: contexto.repartidor });
      assert.ok(!activas.cuerpo.some((e) => e.id === contexto.preparacion));
      assert.equal((await pedir('GET', '/repartidor/entregas?vista=todas', { token: contexto.repartidor })).estado, 400);
    }],
    ['HU-036 CA-4 marca No entregado con motivo y queda en el historial', async ({ pedir, assert, pool, contexto }) => {
      const sinMotivo = await marcar(pedir, contexto.repartidor, contexto.camino, 'NO_ENTREGADO');
      assert.equal(sinMotivo.estado, 400);
      assert.equal(sinMotivo.cuerpo.error.detalles[0].campo, 'motivo');
      const r = await pedir('PUT', `/repartidor/entregas/${contexto.camino}/estado`, {
        token: contexto.repartidor,
        cuerpo: { estado: 'NO_ENTREGADO', motivo: 'Nadie atendió en la dirección' },
      });
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.estado, 'NO_ENTREGADO');
      assert.equal(r.cuerpo.fechaHoraEntregaReal, null);
      const historial = await pedir('GET', '/repartidor/entregas?vista=historial', { token: contexto.repartidor });
      assert.ok(historial.cuerpo.some((e) => e.id === contexto.camino && e.estado === 'NO_ENTREGADO'));
      const [[cambio]] = await pool.query(
        'SELECT estado_anterior AS antes, motivo FROM historial_estado_pedido WHERE id_pedido = ? ORDER BY id_historial DESC LIMIT 1',
        [contexto.camino],
      );
      assert.deepEqual(cambio, { antes: 'EN_CAMINO', motivo: 'Nadie atendió en la dirección' });
    }],
    ['limpieza: borra los pedidos de prueba', async ({ pool }) => {
      const [filas] = await pool.query('SELECT id_pedido AS id FROM pedido WHERE nombre_comprador = ?', [sello]);
      const ids = filas.map((f) => f.id);
      if (!ids.length) return;
      await pool.query('DELETE FROM item_pedido WHERE id_pedido IN (?)', [ids]);
      await pool.query('DELETE FROM direccion_entrega WHERE id_pedido IN (?)', [ids]);
      await pool.query('DELETE FROM pedido WHERE id_pedido IN (?)', [ids]);
    }],
  ],
];
