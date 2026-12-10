const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });
const sello = `Humo checkout ${Date.now()}`;
const FECHA = '2099-10-15';

/** Cuenta los pedidos del cliente creados en esta prueba (destinatario con el sello). */
async function pedidosDePrueba(pool) {
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM pedido WHERE nombre_destinatario = ?', [sello]);
  return Number(n);
}

const confirmar = (pedir, token, cuerpo) => pedir('POST', '/pedidos', { token, cuerpo });

export default [
  'Pedidos: checkout del cliente (HU-023 a HU-026)',
  [
    ['prepara un cliente con un producto en el carrito', async ({ pedir, assert, pool, contexto }) => {
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      const admin = await login(pedir, 'admin@aromaderosas.com');
      assert.equal(cliente.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      contexto.cliente = cliente.cuerpo.token;
      assert.equal((await confirmar(pedir, admin.cuerpo.token, {})).estado, 403, 'Solo el cliente confirma pedidos');
      assert.equal((await confirmar(pedir, undefined, {})).estado, 401);

      const [[producto]] = await pool.query(
        `SELECT p.id_producto AS id FROM producto p JOIN inventario i ON i.id_producto = p.id_producto
          WHERE p.estado = 'ACTIVO' AND i.stock_actual >= 1 ORDER BY p.id_producto LIMIT 1`,
      );
      assert.ok(producto, 'Se necesita un producto activo con stock');
      const [[zona]] = await pool.query("SELECT id_zona AS id FROM zona WHERE estado = 'ACTIVA' ORDER BY id_zona LIMIT 1");
      const [[franja]] = await pool.query("SELECT id_franja_horaria AS id FROM franja_horaria WHERE estado = 'ACTIVA' ORDER BY hora_inicio LIMIT 1");
      // Zona inactiva y franja de cupo 1 solo para esta prueba.
      const [zi] = await pool.execute("INSERT INTO zona (nombre, estado) VALUES (?, 'INACTIVA')", [sello]);
      const [fl] = await pool.execute("INSERT INTO franja_horaria (hora_inicio, hora_fin, cupo_maximo, estado) VALUES ('21:00:00', '21:30:00', 1, 'ACTIVA')");
      Object.assign(contexto, { idProducto: String(producto.id), zona: zona.id, franja: franja.id, zonaInactiva: zi.insertId, franjaLlena: fl.insertId });

      // Carrito vacío de partida (HU-026 CA-4), luego un producto.
      const actual = await pedir('GET', '/carrito', { token: contexto.cliente });
      for (const linea of actual.cuerpo.items ?? []) await pedir('DELETE', `/carrito/items/${linea.id}`, { token: contexto.cliente });
      contexto.base = {
        paraOtraPersona: true,
        nombreDestinatario: sello,
        telefonoDestinatario: '3001234567',
        idZona: contexto.zona,
        direccion: 'Carrera 7 # 12-30',
        barrio: 'Altico',
        ciudad: 'Neiva',
        fechaEntrega: FECHA,
        idFranja: contexto.franja,
        dedicatoria: 'Con cariño',
        metodoPago: 'CONTRAENTREGA',
      };
      const vacio = await confirmar(pedir, contexto.cliente, contexto.base);
      assert.equal(vacio.estado, 409);
      assert.equal(vacio.cuerpo.error.codigo, 'CARRITO_VACIO');

      const agregado = await pedir('POST', '/carrito/items', { token: contexto.cliente, cuerpo: { productoId: contexto.idProducto, cantidad: 1 } });
      assert.ok([200, 201].includes(agregado.estado), JSON.stringify(agregado.cuerpo));
    }],
    ['HU-023 CA-3 / HU-026 CA-2 no crea el pedido si faltan datos', async ({ pedir, assert, pool, contexto }) => {
      const r = await confirmar(pedir, contexto.cliente, { ...contexto.base, telefonoDestinatario: '', direccion: '' });
      assert.equal(r.estado, 400);
      const campos = r.cuerpo.error.detalles.map((d) => d.campo);
      assert.ok(campos.includes('telefonoDestinatario') && campos.includes('direccion'), campos.join(','));
      assert.equal(await pedidosDePrueba(pool), 0);
    }],
    ['HU-023 CA-4 rechaza una zona sin cobertura', async ({ pedir, assert, contexto }) => {
      const r = await confirmar(pedir, contexto.cliente, { ...contexto.base, idZona: contexto.zonaInactiva });
      assert.equal(r.estado, 422);
      assert.equal(r.cuerpo.error.detalles[0].campo, 'idZona');
    }],
    ['HU-024 CA-3 rechaza una franja sin cupo', async ({ pedir, assert, pool, contexto }) => {
      const [[cuenta]] = await pool.query("SELECT id_usuario AS id FROM usuario WHERE correo = 'cliente@aromaderosas.com'");
      await pool.execute(
        `INSERT INTO pedido (id_usuario, id_franja_horaria, nombre_comprador, nombre_destinatario, fecha_entrega, estado, total)
         VALUES (?, ?, 'Ocupa cupo', ?, ?, 'CONFIRMADO', 0)`,
        [cuenta.id, contexto.franjaLlena, `${sello} cupo`, FECHA],
      );
      const r = await confirmar(pedir, contexto.cliente, { ...contexto.base, idFranja: contexto.franjaLlena });
      assert.equal(r.estado, 422);
      assert.equal(r.cuerpo.error.detalles[0].campo, 'idFranja');
      assert.match(r.cuerpo.error.mensaje, /no tiene cupo/);
    }],
    ['HU-038 si no hay stock suficiente no guarda nada y el carrito sigue igual', async ({ pedir, assert, pool, contexto }) => {
      const [[{ stock }]] = await pool.query('SELECT stock_actual AS stock FROM inventario WHERE id_producto = ?', [contexto.idProducto]);
      contexto.stockInicial = stock;
      await pool.execute('UPDATE inventario SET stock_actual = 0 WHERE id_producto = ?', [contexto.idProducto]);
      try {
        const r = await confirmar(pedir, contexto.cliente, contexto.base);
        assert.ok([409, 422].includes(r.estado), JSON.stringify(r.cuerpo));
        assert.equal(await pedidosDePrueba(pool), 0, 'ROLLBACK: no queda ningún pedido');
        const carrito = await pedir('GET', '/carrito', { token: contexto.cliente });
        assert.equal(carrito.cuerpo.items.length, 1, 'El carrito queda como estaba');
      } finally {
        await pool.execute('UPDATE inventario SET stock_actual = ? WHERE id_producto = ?', [contexto.stockInicial, contexto.idProducto]);
      }
    }],
    ['HU-026 confirma: descuenta el stock, registra el pago y vacía el carrito', async ({ pedir, assert, pool, contexto }) => {
      const r = await confirmar(pedir, contexto.cliente, contexto.base);
      assert.equal(r.estado, 201, JSON.stringify(r.cuerpo));
      // CA-1: pedido Confirmado con su código, precio congelado y carrito vacío.
      assert.equal(r.cuerpo.estado, 'CONFIRMADO');
      assert.match(r.cuerpo.codigo, /^AR-\d{4,}$/);
      assert.equal(r.cuerpo.destinatario, sello);
      assert.equal(r.cuerpo.telefonoDestinatario, '3001234567');
      assert.equal(r.cuerpo.items[0].cantidad, 1);
      assert.equal(r.cuerpo.historial[0].estadoNuevo, 'CONFIRMADO');
      const carrito = await pedir('GET', '/carrito', { token: contexto.cliente });
      assert.equal((carrito.cuerpo.items ?? []).length, 0, 'Vacía el carrito');
      contexto.creado = r.cuerpo.id;

      // HU-038: una VENTA por el producto y el stock baja en 1.
      const [[{ stock }]] = await pool.query('SELECT stock_actual AS stock FROM inventario WHERE id_producto = ?', [contexto.idProducto]);
      assert.equal(stock, contexto.stockInicial - 1);
      const [ventas] = await pool.query("SELECT cantidad FROM movimiento_inventario WHERE id_pedido = ? AND tipo = 'VENTA'", [r.cuerpo.id]);
      assert.deepEqual(ventas.map((v) => v.cantidad), [1]);
      // HU-028: pago simulado aprobado por el total del pedido.
      const [pagos] = await pool.query('SELECT metodo, estado, monto FROM pago WHERE id_pedido = ?', [r.cuerpo.id]);
      assert.equal(pagos.length, 1);
      assert.equal(pagos[0].metodo, 'CONTRAENTREGA');
      assert.equal(pagos[0].estado, 'APROBADO');
    }],
    ['E02 el personal ve el pedido por preparar e inicia la preparación', async ({ pedir, assert, contexto }) => {
      const empleado = (await login(pedir, 'empleado@aromaderosas.com')).cuerpo.token;
      assert.equal((await pedir('GET', '/empleado/pedidos', { token: contexto.cliente })).estado, 403, 'El cliente no ve la cola de preparación');

      const lista = await pedir('GET', `/empleado/pedidos?busqueda=${contexto.creado}`, { token: empleado });
      assert.equal(lista.estado, 200, JSON.stringify(lista.cuerpo));
      const fila = lista.cuerpo.find((p) => p.id === contexto.creado);
      assert.ok(fila, 'El pedido confirmado aparece en la cola');
      assert.ok(fila.productos.length > 0, 'Trae el resumen de productos');

      const mal = await pedir('PUT', `/empleado/pedidos/${contexto.creado}/estado`, { token: empleado, cuerpo: { estado: 'CANCELADO', motivo: 'x' } });
      assert.equal(mal.estado, 400, 'El personal solo inicia la preparación');

      const r = await pedir('PUT', `/empleado/pedidos/${contexto.creado}/estado`, { token: empleado, cuerpo: { estado: 'EN_PREPARACION' } });
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.estado, 'EN_PREPARACION');
      const otraVez = await pedir('PUT', `/empleado/pedidos/${contexto.creado}/estado`, { token: empleado, cuerpo: { estado: 'EN_PREPARACION' } });
      assert.equal(otraVez.estado, 422, 'No repite el cambio');
    }],
    ['limpieza: borra carrito, pedidos, zona y franja de prueba', async ({ pedir, pool, contexto }) => {
      const carrito = await pedir('GET', '/carrito', { token: contexto.cliente });
      for (const linea of carrito.cuerpo.items ?? []) await pedir('DELETE', `/carrito/items/${linea.id}`, { token: contexto.cliente });
      const [filas] = await pool.query('SELECT id_pedido AS id FROM pedido WHERE nombre_destinatario LIKE ?', [`${sello}%`]);
      const ids = filas.map((f) => f.id);
      if (ids.length) {
        // Si el pedido se creó de verdad, devuelve el stock que descontó.
        await pool.query(
          `UPDATE inventario i JOIN (SELECT id_producto, SUM(cantidad) AS c FROM movimiento_inventario
             WHERE id_pedido IN (?) AND tipo = 'VENTA' GROUP BY id_producto) v ON v.id_producto = i.id_producto
             SET i.stock_actual = i.stock_actual + v.c`,
          [ids],
        );
        for (const tabla of ['movimiento_inventario', 'pago', 'item_pedido', 'direccion_entrega', 'historial_estado_pedido']) {
          await pool.query(`DELETE FROM ${tabla} WHERE id_pedido IN (?)`, [ids]);
        }
        await pool.query('DELETE FROM pedido WHERE id_pedido IN (?)', [ids]);
      }
      if (contexto.zonaInactiva) await pool.execute('DELETE FROM zona WHERE id_zona = ?', [contexto.zonaInactiva]);
      if (contexto.franjaLlena) await pool.execute('DELETE FROM franja_horaria WHERE id_franja_horaria = ?', [contexto.franjaLlena]);
    }],
  ],
];
