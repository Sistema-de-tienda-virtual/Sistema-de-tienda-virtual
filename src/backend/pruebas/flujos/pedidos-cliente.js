const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });
const sello = `Humo cliente ${Date.now()}`;

async function crearPedido(pool, idUsuario, estado = 'CONFIRMADO') {
  const [r] = await pool.execute(
    `INSERT INTO pedido (id_usuario, id_franja_horaria, nombre_comprador, nombre_destinatario, fecha_entrega, estado, total)
     VALUES (?, (SELECT MIN(id_franja_horaria) FROM franja_horaria), ?, 'Para mamá', '2099-07-01', ?, 45000)`,
    [idUsuario, sello, estado],
  );
  return r.insertId;
}

export default [
  'Pedidos: mis pedidos del cliente (HU-029, HU-030)',
  [
    ['solo el cliente consulta sus pedidos', async ({ pedir, assert, pool, contexto }) => {
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      const admin = await login(pedir, 'admin@aromaderosas.com');
      const equipo = await login(pedir, 'equipo@aromaderosas.com');
      assert.equal(cliente.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      contexto.cliente = cliente.cuerpo.token;
      contexto.antiguo = await crearPedido(pool, cliente.cuerpo.usuario.id);
      contexto.nuevo = await crearPedido(pool, cliente.cuerpo.usuario.id, 'EN_CAMINO');
      contexto.ajeno = await crearPedido(pool, equipo.cuerpo.usuario.id);
      assert.equal((await pedir('GET', '/pedidos/mios')).estado, 401);
      assert.equal((await pedir('GET', '/pedidos/mios', { token: admin.cuerpo.token })).estado, 403);
    }],
    ['HU-029 CA-1 y CA-3 lista solo los míos, del más reciente al más antiguo', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', '/pedidos/mios', { token: contexto.cliente });
      assert.equal(r.estado, 200);
      const ids = r.cuerpo.map((p) => p.id);
      assert.ok(ids.indexOf(contexto.nuevo) < ids.indexOf(contexto.antiguo), 'El más nuevo va primero');
      assert.ok(!ids.includes(contexto.ajeno), 'No ve pedidos de otra cuenta');
      const p = r.cuerpo.find((x) => x.id === contexto.nuevo);
      assert.equal(p.codigo, `AR-${String(p.id).padStart(4, '0')}`);
      assert.equal(p.estado, 'EN_CAMINO');
      assert.equal(p.total, 45000);
      assert.ok(p.fechaCreacion);
    }],
    ['HU-030 CA-1 muestra el detalle de un pedido propio', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/pedidos/${contexto.antiguo}`, { token: contexto.cliente });
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.destinatario, 'Para mamá');
      assert.deepEqual(r.cuerpo.items, []);
    }],
    ['HU-030 CA-3 el pedido de otra cuenta responde 403 y uno inexistente 404', async ({ pedir, assert, contexto }) => {
      const ajeno = await pedir('GET', `/pedidos/${contexto.ajeno}`, { token: contexto.cliente });
      assert.equal(ajeno.estado, 403);
      assert.equal(ajeno.cuerpo.error.codigo, 'SIN_PERMISO');
      assert.equal((await pedir('GET', '/pedidos/999999999', { token: contexto.cliente })).estado, 404);
      assert.equal((await pedir('GET', '/pedidos/abc', { token: contexto.cliente })).estado, 400);
    }],
    ['limpieza: borra los pedidos de prueba', async ({ pool }) => {
      await pool.execute('DELETE FROM pedido WHERE nombre_comprador = ?', [sello]);
    }],
  ],
];
