const login = async (pedir, correo) =>
  (await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } })).cuerpo.token;

const sello = `Humo inventario ${Date.now()}`;
const HOY = new Date().toISOString().slice(0, 10);
const HACE_UN_ANIO = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
const periodo = `desde=${HACE_UN_ANIO}&hasta=${HOY}`;

export default [
  'Inventario, pagos y reportes (HU-037, HU-038, HU-040, HU-041 a HU-043)',
  [
    ['prepara un producto de prueba con 10 unidades y umbral 5', async ({ pedir, assert, pool, contexto }) => {
      contexto.admin = await login(pedir, 'admin@aromaderosas.com');
      contexto.empleado = await login(pedir, 'empleado@aromaderosas.com');
      contexto.cliente = await login(pedir, 'cliente@aromaderosas.com');
      assert.ok(contexto.admin && contexto.empleado && contexto.cliente, '¿Corrió npm run db:usuarios-demo?');
      const [p] = await pool.execute(
        "INSERT INTO producto (id_categoria, nombre, descripcion, precio, fecha_ingreso, estado) VALUES (1, ?, 'Prueba de humo', 10000, CURDATE(), 'ACTIVO')",
        [sello],
      );
      contexto.id = p.insertId;
      await pool.execute('INSERT INTO inventario (id_producto, stock_actual, umbral_stock_minimo) VALUES (?, 10, 5)', [contexto.id]);
    }],
    ['permisos: el cliente no entra; el empleado consulta y registra merma pero no entradas', async ({ pedir, assert, contexto }) => {
      assert.equal((await pedir('GET', '/inventario')).estado, 401);
      assert.equal((await pedir('GET', '/inventario', { token: contexto.cliente })).estado, 403);
      assert.equal((await pedir('GET', '/inventario', { token: contexto.empleado })).estado, 200);
      const entrada = await pedir('POST', `/inventario/${contexto.id}/entradas`, { token: contexto.empleado, cuerpo: { cantidad: 1 } });
      assert.equal(entrada.estado, 403);
      assert.equal((await pedir('GET', '/pagos', { token: contexto.empleado })).estado, 403);
      assert.equal((await pedir('GET', '/dashboard/admin', { token: contexto.empleado })).estado, 403);
    }],
    ['HU-037 lista con búsqueda y filtro de stock', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/inventario?q=${encodeURIComponent(sello)}`, { token: contexto.admin });
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.totalElementos, 1);
      assert.equal(r.cuerpo.items[0].idProducto, contexto.id);
      assert.equal(r.cuerpo.items[0].stockActual, 10);
      const bajo = await pedir('GET', `/inventario?stock=LOW&q=${encodeURIComponent(sello)}`, { token: contexto.admin });
      assert.equal(bajo.cuerpo.totalElementos, 0, 'Con 10 y umbral 5 no está bajo');
      const invalido = await pedir('GET', '/inventario?stock=OTRO', { token: contexto.admin });
      assert.equal(invalido.estado, 400);
    }],
    ['HU-037 entrada: suma stock y deja el movimiento', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', `/inventario/${contexto.id}/entradas`, { token: contexto.admin, cuerpo: { cantidad: 5, motivo: 'Proveedor' } });
      assert.equal(r.estado, 201, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.tipo, 'ENTRADA');
      assert.equal(r.cuerpo.stockAnterior, 10);
      assert.equal(r.cuerpo.stockActual, 15);
      const cero = await pedir('POST', `/inventario/${contexto.id}/entradas`, { token: contexto.admin, cuerpo: { cantidad: 0 } });
      assert.equal(cero.estado, 400);
    }],
    ['HU-040 merma: exige motivo, no deja el stock negativo y baja el stock', async ({ pedir, assert, contexto }) => {
      const sinMotivo = await pedir('POST', `/inventario/${contexto.id}/mermas`, { token: contexto.empleado, cuerpo: { cantidad: 1, motivo: ' ' } });
      assert.equal(sinMotivo.estado, 400);
      const exceso = await pedir('POST', `/inventario/${contexto.id}/mermas`, { token: contexto.empleado, cuerpo: { cantidad: 99, motivo: 'Marchitas' } });
      assert.equal(exceso.estado, 422);
      assert.equal(exceso.cuerpo.error.codigo, 'STOCK_INSUFICIENTE');
      const r = await pedir('POST', `/inventario/${contexto.id}/mermas`, { token: contexto.empleado, cuerpo: { cantidad: 12, motivo: 'Marchitas' } });
      assert.equal(r.estado, 201, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.stockActual, 3);
      const bajo = await pedir('GET', `/inventario?stock=LOW&q=${encodeURIComponent(sello)}`, { token: contexto.admin });
      assert.equal(bajo.cuerpo.totalElementos, 1, 'Con 3 y umbral 5 queda en stock bajo');
    }],
    ['movimientos del producto, del más reciente al más antiguo', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/inventario/${contexto.id}/movimientos`, { token: contexto.admin });
      assert.equal(r.estado, 200);
      assert.deepEqual(r.cuerpo.items.map((m) => m.tipo), ['MERMA', 'ENTRADA']);
      const soloMermas = await pedir('GET', `/inventario/${contexto.id}/movimientos?tipo=MERMA`, { token: contexto.admin });
      assert.equal(soloMermas.cuerpo.totalElementos, 1);
      assert.equal((await pedir('GET', '/inventario/999999999', { token: contexto.admin })).estado, 404);
    }],
    ['pagos: resumen, historial y validación del periodo', async ({ pedir, assert, contexto }) => {
      const resumen = await pedir('GET', `/pagos/resumen?${periodo}`, { token: contexto.admin });
      assert.equal(resumen.estado, 200, JSON.stringify(resumen.cuerpo));
      assert.equal(typeof resumen.cuerpo.montoAprobado, 'number');
      const lista = await pedir('GET', '/pagos?size=5', { token: contexto.admin });
      assert.equal(lista.estado, 200);
      assert.ok(Array.isArray(lista.cuerpo.items));
      const alReves = await pedir('GET', `/pagos/resumen?desde=${HOY}&hasta=${HACE_UN_ANIO}`, { token: contexto.admin });
      assert.equal(alReves.estado, 400);
      assert.equal((await pedir('GET', '/pagos?q=abc', { token: contexto.admin })).estado, 400);
    }],
    ['reportes y resúmenes responden con su forma', async ({ pedir, assert, contexto }) => {
      const ventas = await pedir('GET', `/reportes/ventas?${periodo}`, { token: contexto.admin });
      assert.equal(ventas.estado, 200, JSON.stringify(ventas.cuerpo));
      assert.ok(Array.isArray(ventas.cuerpo.ventasPorSemana));
      const top = await pedir('GET', `/reportes/productos-mas-vendidos?${periodo}&limite=5`, { token: contexto.admin });
      assert.equal(top.estado, 200);
      const estados = await pedir('GET', `/reportes/pedidos-por-estado?${periodo}`, { token: contexto.admin });
      assert.equal(estados.estado, 200);
      const admin = await pedir('GET', '/dashboard/admin', { token: contexto.admin });
      assert.equal(admin.estado, 200, JSON.stringify(admin.cuerpo));
      assert.ok(admin.cuerpo.inventarioBajo.some((p) => p.idProducto === contexto.id));
      assert.equal(admin.cuerpo.actividadReciente[0].idProducto, contexto.id);
      const empleado = await pedir('GET', '/dashboard/employee', { token: contexto.empleado });
      assert.equal(empleado.estado, 200, JSON.stringify(empleado.cuerpo));
      assert.ok(empleado.cuerpo.mermasHoy >= 1);
    }],
    ['limpieza: borra el producto de prueba y sus movimientos', async ({ pool, contexto }) => {
      if (!contexto.id) return;
      await pool.execute('DELETE FROM movimiento_inventario WHERE id_producto = ?', [contexto.id]);
      await pool.execute('DELETE FROM inventario WHERE id_producto = ?', [contexto.id]);
      await pool.execute('DELETE FROM producto WHERE id_producto = ?', [contexto.id]);
    }],
  ],
];
