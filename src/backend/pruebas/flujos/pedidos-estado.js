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

const cambiar = (pedir, token, id, estado, motivo) => pedir('PUT', `/admin/pedidos/${id}/estado`, { token, cuerpo: { estado, motivo } });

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
      const r = await cambiar(pedir, contexto.admin, contexto.id, 'CANCELADO', 'Prueba');
      assert.equal(r.estado, 422);
      assert.match(r.cuerpo.error.mensaje, /ya no cambia de estado/);
    }],
    ['HU-033 CA-1 el detalle trae el historial con quién y cuándo', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/admin/pedidos/${contexto.id}`, { token: contexto.admin });
      assert.deepEqual(r.cuerpo.historial.map((h) => h.estadoNuevo), ['EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO']);
      assert.equal(r.cuerpo.historial[0].estadoAnterior, 'CONFIRMADO');
      assert.match(r.cuerpo.historial[0].usuario, /Administrador/);
      assert.match(r.cuerpo.historial[0].fechaHora, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    }],
    ['HU-033 CA-3 cancelar exige el motivo', async ({ pedir, assert, pool, contexto }) => {
      contexto.cancelable = await crearPedido(pool, contexto.idCliente);
      const r = await cambiar(pedir, contexto.admin, contexto.cancelable, 'CANCELADO');
      assert.equal(r.estado, 400);
      assert.equal(r.cuerpo.error.detalles[0].campo, 'motivo');
    }],
    ['HU-033 CA-3 / AD17 cancela con motivo y devuelve el stock vendido (RN-23)', async ({ pedir, assert, pool, contexto }) => {
      const id = contexto.cancelable;
      const [[producto]] = await pool.query('SELECT id_producto AS id, stock_actual AS stock FROM inventario ORDER BY id_producto LIMIT 1');
      // Simula lo que hará descontarStock en el checkout: una VENTA de 2 unidades para este pedido.
      await pool.execute(
        "INSERT INTO movimiento_inventario (id_producto, id_usuario, id_pedido, tipo, cantidad) VALUES (?, ?, ?, 'VENTA', 2)",
        [producto.id, contexto.idCliente, id],
      );
      const r = await cambiar(pedir, contexto.admin, id, 'CANCELADO', 'El cliente pidió cancelar');
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.estado, 'CANCELADO');
      assert.equal(r.cuerpo.historial.at(-1).motivo, 'El cliente pidió cancelar');
      const [[despues]] = await pool.query('SELECT stock_actual AS stock FROM inventario WHERE id_producto = ?', [producto.id]);
      assert.equal(despues.stock, producto.stock + 2, 'Devuelve las 2 unidades vendidas');
      const [[entrada]] = await pool.query(
        "SELECT cantidad, motivo FROM movimiento_inventario WHERE tipo = 'ENTRADA' AND motivo = ?",
        [`Devolución por cancelación del pedido ${r.cuerpo.codigo}`],
      );
      assert.equal(entrada.cantidad, 2);
      // Deja el inventario como estaba: la VENTA era simulada.
      await pool.execute('UPDATE inventario SET stock_actual = stock_actual - 2 WHERE id_producto = ?', [producto.id]);
      await pool.execute("DELETE FROM movimiento_inventario WHERE tipo = 'ENTRADA' AND motivo = ?", [entrada.motivo]);
    }],
    ['HU-036 CA-4 En camino → No entregado con motivo → reprogramar', async ({ pedir, assert, pool, contexto }) => {
      const id = await crearPedido(pool, contexto.idCliente, 'EN_CAMINO');
      await pool.execute('UPDATE pedido SET id_repartidor = ? WHERE id_pedido = ?', [contexto.idRepartidor, id]);
      assert.equal((await cambiar(pedir, contexto.admin, id, 'NO_ENTREGADO')).estado, 400);
      const fallido = await cambiar(pedir, contexto.admin, id, 'NO_ENTREGADO', 'No había nadie en la dirección');
      assert.equal(fallido.cuerpo.estado, 'NO_ENTREGADO');
      assert.equal((await cambiar(pedir, contexto.admin, id, 'ENTREGADO')).estado, 422);
      const reprogramado = await cambiar(pedir, contexto.admin, id, 'EN_PREPARACION');
      assert.equal(reprogramado.cuerpo.estado, 'EN_PREPARACION');
    }],
    ['limpieza: borra los pedidos de prueba', async ({ pool }) => {
      const [filas] = await pool.query('SELECT id_pedido AS id FROM pedido WHERE nombre_comprador = ?', [sello]);
      const ids = filas.map((f) => f.id);
      if (!ids.length) return;
      await pool.query('DELETE FROM movimiento_inventario WHERE id_pedido IN (?)', [ids]);
      await pool.query('DELETE FROM pedido WHERE id_pedido IN (?)', [ids]);
    }],
  ],
];
