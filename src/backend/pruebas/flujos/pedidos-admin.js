const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });

// Fecha lejana y nombres únicos para no chocar con 02-datos-prueba.sql ni con otros flujos.
const fechaPrueba = '2099-03-15';
const sello = `Humo ${Date.now()}`;

/** Crea un pedido completo directamente en la BD (el checkout llega en otro PR). */
async function crearPedido(pool, { idCliente, estado, destinatario }) {
  const [franja] = await pool.query("SELECT id_franja_horaria AS id FROM franja_horaria WHERE estado = 'ACTIVA' ORDER BY hora_inicio LIMIT 1");
  const [productos] = await pool.query('SELECT id_producto AS id, precio FROM producto ORDER BY id_producto LIMIT 2');
  const total = productos[0].precio * 2 + productos[1].precio;
  const [r] = await pool.execute(
    `INSERT INTO pedido (id_usuario, id_franja_horaria, nombre_comprador, nombre_destinatario, fecha_entrega, dedicatoria, estado, total)
     VALUES (?, ?, ?, ?, ?, 'Con cariño', ?, ?)`,
    [idCliente, franja[0].id, sello, destinatario, fechaPrueba, estado, total],
  );
  await pool.execute(
    `INSERT INTO direccion_entrega (id_pedido, id_zona, direccion, barrio, ciudad, referencia)
     VALUES (?, (SELECT MIN(id_zona) FROM zona), 'Calle 1 # 2-3', 'Centro', 'Neiva', 'Portería')`,
    [r.insertId],
  );
  await pool.query('INSERT INTO item_pedido (id_pedido, id_producto, cantidad, precio_unitario) VALUES ?', [
    [
      [r.insertId, productos[0].id, 2, productos[0].precio],
      [r.insertId, productos[1].id, 1, productos[1].precio],
    ],
  ]);
  return { id: r.insertId, total };
}

export default [
  'Pedidos: listado y detalle del administrador (HU-032)',
  [
    ['solo el administrador ve los pedidos', async ({ pedir, assert, pool, contexto }) => {
      const admin = await login(pedir, 'admin@aromaderosas.com');
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      const empleado = await login(pedir, 'empleado@aromaderosas.com');
      assert.equal(admin.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      contexto.admin = admin.cuerpo.token;
      contexto.idCliente = cliente.cuerpo.usuario.id;
      assert.equal((await pedir('GET', '/admin/pedidos')).estado, 401);
      assert.equal((await pedir('GET', '/admin/pedidos', { token: cliente.cuerpo.token })).estado, 403);
      assert.equal((await pedir('GET', '/admin/pedidos', { token: empleado.cuerpo.token })).estado, 403);
      contexto.confirmado = await crearPedido(pool, { idCliente: contexto.idCliente, estado: 'CONFIRMADO', destinatario: 'Rosa Confirmada' });
      contexto.preparacion = await crearPedido(pool, { idCliente: contexto.idCliente, estado: 'EN_PREPARACION', destinatario: 'Lirio Preparado' });
    }],
    ['HU-032 CA-1 lista los pedidos del más reciente al más antiguo', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', '/admin/pedidos', { token: contexto.admin });
      assert.equal(r.estado, 200);
      const ids = r.cuerpo.map((p) => p.id);
      assert.ok(ids.indexOf(contexto.preparacion.id) < ids.indexOf(contexto.confirmado.id), 'El más nuevo va primero');
      const p = r.cuerpo.find((x) => x.id === contexto.confirmado.id);
      assert.equal(p.codigo, `AR-${String(p.id).padStart(4, '0')}`);
      assert.equal(p.destinatario, 'Rosa Confirmada');
      assert.equal(p.fechaEntrega, fechaPrueba);
      assert.match(p.horaInicio, /^\d{2}:\d{2}:\d{2}$/);
      assert.equal(p.total, contexto.confirmado.total);
      assert.equal(p.estado, 'CONFIRMADO');
      assert.equal(p.repartidor, null);
    }],
    ['HU-032 CA-2 y CA-3 filtra por estado y por fecha de entrega', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/admin/pedidos?estado=EN_PREPARACION&fecha=${fechaPrueba}`, { token: contexto.admin });
      assert.deepEqual(r.cuerpo.map((p) => p.id), [contexto.preparacion.id]);
      const fecha = await pedir('GET', `/admin/pedidos?fecha=${fechaPrueba}`, { token: contexto.admin });
      assert.deepEqual(fecha.cuerpo.map((p) => p.id).sort(), [contexto.confirmado.id, contexto.preparacion.id].sort());
      const malo = await pedir('GET', '/admin/pedidos?estado=PERDIDO&fecha=2026-02-30', { token: contexto.admin });
      assert.equal(malo.estado, 400);
      assert.deepEqual(malo.cuerpo.error.detalles.map((d) => d.campo).sort(), ['estado', 'fecha']);
    }],
    ['busca por código o por nombre del destinatario', async ({ pedir, assert, contexto }) => {
      const codigo = `AR-${String(contexto.confirmado.id).padStart(4, '0')}`;
      const porCodigo = await pedir('GET', `/admin/pedidos?busqueda=${codigo}`, { token: contexto.admin });
      assert.deepEqual(porCodigo.cuerpo.map((p) => p.id), [contexto.confirmado.id]);
      const porNombre = await pedir('GET', `/admin/pedidos?busqueda=${encodeURIComponent('lirio prep')}&fecha=${fechaPrueba}`, { token: contexto.admin });
      assert.deepEqual(porNombre.cuerpo.map((p) => p.id), [contexto.preparacion.id]);
    }],
    ['AD12 muestra el detalle con dirección, dedicatoria y productos', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/admin/pedidos/${contexto.confirmado.id}`, { token: contexto.admin });
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.comprador, sello);
      assert.equal(r.cuerpo.correoCliente, 'cliente@aromaderosas.com');
      assert.equal(r.cuerpo.dedicatoria, 'Con cariño');
      const { direccion, barrio, ciudad, zona } = r.cuerpo.entrega;
      assert.deepEqual({ direccion, barrio, ciudad }, { direccion: 'Calle 1 # 2-3', barrio: 'Centro', ciudad: 'Neiva' });
      assert.ok(zona);
      assert.equal(r.cuerpo.items.length, 2);
      assert.equal(r.cuerpo.items[0].cantidad, 2);
      assert.equal(r.cuerpo.items[0].subtotal, r.cuerpo.items[0].precioUnitario * 2);
      assert.equal(r.cuerpo.items.reduce((s, i) => s + i.subtotal, 0), r.cuerpo.total);
    }],
    ['un pedido inexistente responde 404 y un id inválido 400', async ({ pedir, assert, contexto }) => {
      assert.equal((await pedir('GET', '/admin/pedidos/999999999', { token: contexto.admin })).estado, 404);
      assert.equal((await pedir('GET', '/admin/pedidos/abc', { token: contexto.admin })).estado, 400);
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
