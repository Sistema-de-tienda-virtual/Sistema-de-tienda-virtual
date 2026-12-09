const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });
const sello = `Humo estado ${Date.now()}`;

/** Pedido mínimo creado en la BD (el checkout llega en otro PR). */
async function crearPedido(pool, idCliente, estado = 'CONFIRMADO') {
  const [r] = await pool.execute(
    `INSERT INTO pedido (id_usuario, id_franja_horaria, nombre_comprador, nombre_destinatario, fecha_entrega, estado, total)
     VALUES (?, (SELECT MIN(id_franja_horaria) FROM franja_horaria), ?, 'Destinatario', '2099-04-20', ?, 0)`,
    [idCliente, sello, estado],
  );
  return r.insertId;
}

const cambiar = (pedir, token, id, estado) => pedir('PUT', `/admin/pedidos/${id}/estado`, { token, cuerpo: { estado } });

export default [
  'Pedidos: cambio de estado del administrador (HU-033)',
  [
    ['solo el administrador cambia el estado', async ({ pedir, assert, pool, contexto }) => {
      const admin = await login(pedir, 'admin@aromaderosas.com');
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      const repartidor = await login(pedir, 'repartidor@aromaderosas.com');
      assert.equal(admin.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      contexto.admin = admin.cuerpo.token;
      contexto.idCliente = cliente.cuerpo.usuario.id;
      contexto.idRepartidor = repartidor.cuerpo.usuario.id;
      contexto.id = await crearPedido(pool, contexto.idCliente);
      assert.equal((await cambiar(pedir, cliente.cuerpo.token, contexto.id, 'EN_PREPARACION')).estado, 403);
      assert.equal((await cambiar(pedir, undefined, contexto.id, 'EN_PREPARACION')).estado, 401);
    }],
    ['valida el cuerpo y responde 404 si el pedido no existe', async ({ pedir, assert, contexto }) => {
      const malo = await cambiar(pedir, contexto.admin, contexto.id, 'PERDIDO');
      assert.equal(malo.estado, 400);
      assert.equal(malo.cuerpo.error.detalles[0].campo, 'estado');
      assert.equal((await cambiar(pedir, contexto.admin, 999999999, 'EN_PREPARACION')).estado, 404);
    }],
    ['HU-033 CA-2 / AD16 rechaza un salto en el ciclo con 422', async ({ pedir, assert, contexto }) => {
      const r = await cambiar(pedir, contexto.admin, contexto.id, 'ENTREGADO');
      assert.equal(r.estado, 422);
      assert.equal(r.cuerpo.error.codigo, 'REGLA_NEGOCIO');
      assert.match(r.cuerpo.error.mensaje, /solo avanza/);
    }],
    ['HU-033 CA-1 avanza a En preparación y devuelve el detalle (AD18)', async ({ pedir, assert, contexto }) => {
      const r = await cambiar(pedir, contexto.admin, contexto.id, 'EN_PREPARACION');
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.estado, 'EN_PREPARACION');
      assert.equal(r.cuerpo.id, contexto.id);
    }],
    ['AD15 no pasa a En camino sin repartidor', async ({ pedir, assert, contexto }) => {
      const r = await cambiar(pedir, contexto.admin, contexto.id, 'EN_CAMINO');
      assert.equal(r.estado, 422);
      assert.match(r.cuerpo.error.mensaje, /Asigna un repartidor/);
    }],
    ['con repartidor llega a Entregado y guarda la fecha real (RF-036)', async ({ pedir, assert, pool, contexto }) => {
      await pool.execute('UPDATE pedido SET id_repartidor = ? WHERE id_pedido = ?', [contexto.idRepartidor, contexto.id]);
      assert.equal((await cambiar(pedir, contexto.admin, contexto.id, 'EN_CAMINO')).cuerpo.estado, 'EN_CAMINO');
      const entregado = await cambiar(pedir, contexto.admin, contexto.id, 'ENTREGADO');
      assert.equal(entregado.cuerpo.estado, 'ENTREGADO');
      assert.match(entregado.cuerpo.fechaHoraEntregaReal, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    }],
    ['HU-033 CA-4 no cancela un pedido entregado', async ({ pedir, assert, contexto }) => {
      const r = await cambiar(pedir, contexto.admin, contexto.id, 'CANCELADO');
      assert.equal(r.estado, 422);
      assert.match(r.cuerpo.error.mensaje, /ya no cambia de estado/);
    }],
    ['HU-033 CA-3 / AD17 cancela un pedido confirmado', async ({ pedir, assert, pool, contexto }) => {
      const id = await crearPedido(pool, contexto.idCliente);
      const r = await cambiar(pedir, contexto.admin, id, 'CANCELADO');
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.estado, 'CANCELADO');
      assert.equal(r.cuerpo.fechaHoraEntregaReal, null);
    }],
    ['limpieza: borra los pedidos de prueba', async ({ pool }) => {
      await pool.execute('DELETE FROM pedido WHERE nombre_comprador = ?', [sello]);
    }],
  ],
];
