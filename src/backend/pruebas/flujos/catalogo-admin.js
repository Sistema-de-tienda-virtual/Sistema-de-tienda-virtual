const sello = Date.now();

const producto = (extra = {}) => ({
  nombre: `Ramo Primavera ${sello}`,
  descripcion: 'Ramo de rosas frescas con follaje.',
  precio: 120000,
  idCategoria: 2,
  ocasiones: [1, 2],
  fechaIngreso: '2026-10-21',
  vidaUtilDias: 7,
  stockInicial: 12,
  ...extra,
});

export default [
  'Catálogo administrativo: HU-009 a HU-012',
  [
    ['solo el administrador entra', async ({ pedir, assert, contexto }) => {
      const admin = await pedir('POST', '/auth/login', { cuerpo: { correo: 'admin@aromaderosas.com', contrasena: process.env.DEMO_CONTRASENA } });
      const empleado = await pedir('POST', '/auth/login', { cuerpo: { correo: 'empleado@aromaderosas.com', contrasena: process.env.DEMO_CONTRASENA } });
      assert.equal(admin.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      contexto.admin = admin.cuerpo.token;
      contexto.idAdmin = admin.cuerpo.usuario.id;
      assert.equal((await pedir('GET', '/admin/productos', { token: empleado.cuerpo.token })).estado, 403);
    }],
    ['HU-009 valida precio, stock y campos obligatorios (AD23)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/admin/productos', {
        token: contexto.admin,
        cuerpo: producto({ nombre: '', precio: 0, stockInicial: -1, vidaUtilDias: 0, fechaIngreso: 'ayer' }),
      });
      assert.equal(r.estado, 400);
      const campos = [...new Set(r.cuerpo.error.detalles.map((d) => d.campo))].sort();
      assert.deepEqual(campos, ['fechaIngreso', 'nombre', 'precio', 'stockInicial', 'vidaUtilDias']);
      const decimales = await pedir('POST', '/admin/productos', { token: contexto.admin, cuerpo: producto({ precio: 10.555 }) });
      assert.equal(decimales.estado, 400);
      const categoria = await pedir('POST', '/admin/productos', { token: contexto.admin, cuerpo: producto({ idCategoria: 9999 }) });
      assert.equal(categoria.estado, 400);
      assert.equal(categoria.cuerpo.error.detalles[0].campo, 'idCategoria');
    }],
    ['HU-009 crea el producto con su inventario y una ENTRADA por el stock inicial (RN-15)', async ({ pedir, assert, pool, contexto }) => {
      const r = await pedir('POST', '/admin/productos', { token: contexto.admin, cuerpo: producto() });
      assert.equal(r.estado, 201, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.stock, 12);
      assert.equal(r.cuerpo.estado, 'ACTIVO');
      assert.deepEqual(r.cuerpo.ocasiones, [1, 2]);
      assert.match(r.cuerpo.codigo, /^PR-\d{3,}$/);
      contexto.id = r.cuerpo.id;
      const [movs] = await pool.query('SELECT tipo, cantidad, id_usuario FROM movimiento_inventario WHERE id_producto = ?', [contexto.id]);
      assert.deepEqual(movs, [{ tipo: 'ENTRADA', cantidad: 12, id_usuario: contexto.idAdmin }]);
    }],
    ['HU-009 con stock inicial 0 no registra movimientos', async ({ pedir, assert, pool, contexto }) => {
      const r = await pedir('POST', '/admin/productos', { token: contexto.admin, cuerpo: producto({ nombre: `Sin stock ${sello}`, stockInicial: 0 }) });
      assert.equal(r.estado, 201);
      contexto.idSinStock = r.cuerpo.id;
      const [movs] = await pool.query('SELECT 1 FROM movimiento_inventario WHERE id_producto = ?', [r.cuerpo.id]);
      assert.equal(movs.length, 0);
    }],
    ['HU-010 edita los datos comerciales sin tocar el stock', async ({ pedir, assert, contexto }) => {
      const datos = producto({ nombre: `Ramo Primavera XL ${sello}`, precio: 135000.5, ocasiones: [3] });
      delete datos.stockInicial;
      const r = await pedir('PUT', `/admin/productos/${contexto.id}`, { token: contexto.admin, cuerpo: { ...datos, stock: 999 } });
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      assert.equal(r.cuerpo.precio, 135000.5);
      assert.deepEqual(r.cuerpo.ocasiones, [3]);
      assert.equal(r.cuerpo.stock, 12);
    }],
    ['el listado busca por nombre sin distinguir mayúsculas y por ocasión', async ({ pedir, assert, contexto }) => {
      const porNombre = await pedir('GET', `/admin/productos?busqueda=${encodeURIComponent('ramo primavera xl ' + sello)}`, { token: contexto.admin });
      assert.deepEqual(porNombre.cuerpo.map((p) => p.id), [contexto.id]);
      const porOcasion = await pedir('GET', `/admin/productos?busqueda=${encodeURIComponent('amor y amistad')}`, { token: contexto.admin });
      assert.ok(porOcasion.cuerpo.some((p) => p.id === contexto.id));
    }],
    ['HU-011 desactiva el producto y conserva su historial (RN-16)', async ({ pedir, assert, pool, contexto }) => {
      const r = await pedir('PATCH', `/admin/productos/${contexto.id}/estado`, { token: contexto.admin, cuerpo: { estado: 'INACTIVO' } });
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.estado, 'INACTIVO');
      const [movs] = await pool.query('SELECT 1 FROM movimiento_inventario WHERE id_producto = ?', [contexto.id]);
      assert.equal(movs.length, 1);
      const inactivos = await pedir('GET', '/admin/productos?estado=INACTIVO', { token: contexto.admin });
      assert.ok(inactivos.cuerpo.some((p) => p.id === contexto.id));
    }],
    ['HU-012 crea una categoría y rechaza el nombre repetido aunque cambien tildes o mayúsculas (RN-17, AD28)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/admin/categorias', { token: contexto.admin, cuerpo: { nombre: `Girasóles ${sello}` } });
      assert.equal(r.estado, 201);
      assert.equal(r.cuerpo.productos, 0);
      contexto.idCategoria = r.cuerpo.id;
      const dup = await pedir('POST', '/admin/categorias', { token: contexto.admin, cuerpo: { nombre: `GIRASOLES ${sello}` } });
      assert.equal(dup.estado, 409);
      assert.equal(dup.cuerpo.error.detalles[0].campo, 'nombre');
    }],
    ['HU-012 renombra y desactiva; una categoría inactiva no se puede usar en productos nuevos', async ({ pedir, assert, contexto }) => {
      const ren = await pedir('PUT', `/admin/categorias/${contexto.idCategoria}`, { token: contexto.admin, cuerpo: { nombre: `Girasoles ${sello}` } });
      assert.equal(ren.estado, 200);
      const des = await pedir('PATCH', `/admin/categorias/${contexto.idCategoria}/estado`, { token: contexto.admin, cuerpo: { estado: 'INACTIVA' } });
      assert.equal(des.cuerpo.estado, 'INACTIVA');
      const p = await pedir('POST', '/admin/productos', { token: contexto.admin, cuerpo: producto({ nombre: `X ${sello}`, idCategoria: contexto.idCategoria }) });
      assert.equal(p.estado, 400);
    }],
    ['HU-012 ocasiones: crear, duplicado y listado', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/admin/ocasiones', { token: contexto.admin, cuerpo: { nombre: `Grado ${sello}` } });
      assert.equal(r.estado, 201);
      contexto.idOcasion = r.cuerpo.id;
      assert.equal((await pedir('POST', '/admin/ocasiones', { token: contexto.admin, cuerpo: { nombre: `grado ${sello}` } })).estado, 409);
      const lista = await pedir('GET', '/admin/ocasiones', { token: contexto.admin });
      assert.ok(lista.cuerpo.some((o) => o.id === contexto.idOcasion));
    }],
    ['limpieza: borra los datos de prueba', async ({ pool, contexto }) => {
      for (const id of [contexto.id, contexto.idSinStock].filter(Boolean)) {
        await pool.query('DELETE FROM movimiento_inventario WHERE id_producto = ?', [id]);
        await pool.query('DELETE FROM inventario WHERE id_producto = ?', [id]);
        await pool.query('DELETE FROM producto WHERE id_producto = ?', [id]);
      }
      if (contexto.idCategoria) await pool.query('DELETE FROM categoria WHERE id_categoria = ?', [contexto.idCategoria]);
      if (contexto.idOcasion) await pool.query('DELETE FROM ocasion WHERE id_ocasion = ?', [contexto.idOcasion]);
    }],
  ],
];
