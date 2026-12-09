const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });
const sello = `Humo repartidor ${Date.now()}`;

async function crearPedido(pool, idCliente, estado) {
  const [r] = await pool.execute(
    `INSERT INTO pedido (id_usuario, id_franja_horaria, nombre_comprador, nombre_destinatario, fecha_entrega, estado, total)
     VALUES (?, (SELECT MIN(id_franja_horaria) FROM franja_horaria), ?, 'Destinatario', '2099-05-10', ?, 0)`,
    [idCliente, sello, estado],
  );
  return r.insertId;
}

const asignar = (pedir, token, id, idRepartidor) => pedir('PUT', `/admin/pedidos/${id}/repartidor`, { token, cuerpo: { idRepartidor } });

export default [
  'Pedidos: asignación de repartidor (HU-034)',
  [
    ['solo el administrador asigna repartidor', async ({ pedir, assert, pool, contexto }) => {
      const admin = await login(pedir, 'admin@aromaderosas.com');
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      const repartidor = await login(pedir, 'repartidor@aromaderosas.com');
      const equipo = await login(pedir, 'equipo@aromaderosas.com');
      assert.equal(admin.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      Object.assign(contexto, {
        admin: admin.cuerpo.token,
        idCliente: cliente.cuerpo.usuario.id,
        idRepartidor: repartidor.cuerpo.usuario.id,
        idEquipo: equipo.cuerpo.usuario.id,
      });
      contexto.id = await crearPedido(pool, contexto.idCliente, 'EN_PREPARACION');
      assert.equal((await asignar(pedir, repartidor.cuerpo.token, contexto.id, contexto.idRepartidor)).estado, 403);
    }],
    ['HU-034 CA-1 asigna un repartidor activo y devuelve el detalle', async ({ pedir, assert, contexto }) => {
      const r = await asignar(pedir, contexto.admin, contexto.id, contexto.idRepartidor);
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.idRepartidor, contexto.idRepartidor);
      assert.ok(r.cuerpo.repartidor);
    }],
    ['HU-034 CA-2 reasigna a otro repartidor (RN-25: uno a la vez)', async ({ pedir, assert, contexto }) => {
      const r = await asignar(pedir, contexto.admin, contexto.id, contexto.idEquipo);
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.idRepartidor, contexto.idEquipo);
    }],
    ['AD15 rechaza una cuenta que no es repartidor o no está activa', async ({ pedir, assert, pool, contexto }) => {
      const cliente = await asignar(pedir, contexto.admin, contexto.id, contexto.idCliente);
      assert.equal(cliente.estado, 400);
      assert.equal(cliente.cuerpo.error.detalles[0].campo, 'idRepartidor');
      await pool.execute("UPDATE usuario SET estado = 'DESACTIVADO' WHERE id_usuario = ?", [contexto.idRepartidor]);
      try {
        assert.equal((await asignar(pedir, contexto.admin, contexto.id, contexto.idRepartidor)).estado, 400);
      } finally {
        await pool.execute("UPDATE usuario SET estado = 'ACTIVO' WHERE id_usuario = ?", [contexto.idRepartidor]);
      }
      assert.equal((await asignar(pedir, contexto.admin, contexto.id, 0)).estado, 400);
    }],
    ['HU-034 CA-3 no asigna a un pedido Confirmado ni cambia uno En camino', async ({ pedir, assert, pool, contexto }) => {
      const confirmado = await crearPedido(pool, contexto.idCliente, 'CONFIRMADO');
      const r = await asignar(pedir, contexto.admin, confirmado, contexto.idRepartidor);
      assert.equal(r.estado, 422);
      assert.equal(r.cuerpo.error.mensaje, 'El pedido debe estar en preparación antes de asignar repartidor.');
      await pool.execute("UPDATE pedido SET estado = 'EN_CAMINO' WHERE id_pedido = ?", [contexto.id]);
      assert.equal((await asignar(pedir, contexto.admin, contexto.id, contexto.idRepartidor)).estado, 422);
      assert.equal((await asignar(pedir, contexto.admin, 999999999, contexto.idRepartidor)).estado, 404);
    }],
    ['limpieza: borra los pedidos de prueba', async ({ pool }) => {
      await pool.execute('DELETE FROM pedido WHERE nombre_comprador = ?', [sello]);
    }],
  ],
];
