const sello = Date.now();
const correo = `equipo.${sello}@prueba.com`;

async function token(pedir, correoLogin) {
  const r = await pedir('POST', '/auth/login', { cuerpo: { correo: correoLogin, contrasena: process.env.DEMO_CONTRASENA } });
  if (r.estado !== 200) throw new Error(`No se pudo iniciar sesión con ${correoLogin}. ¿Corrió npm run db:usuarios-demo?`);
  return r.cuerpo;
}

export default [
  'Usuarios: HU-006 cuentas del personal',
  [
    ['solo el administrador puede entrar (RN-06)', async ({ pedir, assert, contexto }) => {
      const admin = await token(pedir, 'admin@aromaderosas.com');
      const cliente = await token(pedir, 'cliente@aromaderosas.com');
      contexto.admin = admin.token;
      contexto.idAdmin = admin.usuario.id;
      assert.equal((await pedir('GET', '/admin/usuarios')).estado, 401);
      const r = await pedir('GET', '/admin/usuarios', { token: cliente.token });
      assert.equal(r.estado, 403);
      assert.equal(r.cuerpo.error.codigo, 'SIN_PERMISO');
    }],
    ['valida los datos y exige al menos un rol', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/admin/usuarios', { token: contexto.admin, cuerpo: { nombre: '', correo: 'x', contrasena: 'corta', roles: [] } });
      assert.equal(r.estado, 400);
      const campos = [...new Set(r.cuerpo.error.detalles.map((d) => d.campo))].sort();
      assert.deepEqual(campos, ['contrasena', 'correo', 'nombre', 'roles']);
      const cliente = await pedir('POST', '/admin/usuarios', { token: contexto.admin, cuerpo: { nombre: 'X', correo, contrasena: 'Clave2026', roles: ['CLIENTE'] } });
      assert.equal(cliente.estado, 400, 'CLIENTE no se asigna desde aquí');
    }],
    ['crea una cuenta con varios roles (RN-G6)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/admin/usuarios', {
        token: contexto.admin,
        cuerpo: { nombre: 'Valentina Ruiz', correo, contrasena: 'Clave2026', roles: ['EMPLEADO', 'REPARTIDOR'] },
      });
      assert.equal(r.estado, 201, JSON.stringify(r.cuerpo));
      assert.deepEqual(r.cuerpo.roles, ['EMPLEADO', 'REPARTIDOR']);
      contexto.id = r.cuerpo.id;
      const login = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Clave2026' } });
      assert.deepEqual(login.cuerpo.usuario.roles, ['EMPLEADO', 'REPARTIDOR']);
      contexto.tokenEquipo = login.cuerpo.token;
    }],
    ['correo duplicado responde 409 (AD54)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/admin/usuarios', { token: contexto.admin, cuerpo: { nombre: 'Otra', correo, contrasena: 'Clave2026', roles: ['EMPLEADO'] } });
      assert.equal(r.estado, 409);
      assert.equal(r.cuerpo.error.detalles[0].campo, 'correo');
    }],
    ['lista y filtra el personal (repartidores activos para asignar pedidos)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', `/admin/usuarios?rol=REPARTIDOR&estado=ACTIVO`, { token: contexto.admin });
      assert.equal(r.estado, 200);
      assert.ok(r.cuerpo.some((u) => u.id === contexto.id));
      assert.ok(r.cuerpo.every((u) => u.roles.includes('REPARTIDOR') && u.estado === 'ACTIVO'));
      const personal = await pedir('GET', '/admin/usuarios', { token: contexto.admin });
      assert.ok(personal.cuerpo.every((u) => u.roles.some((rol) => rol !== 'CLIENTE')));
    }],
    ['cambia los roles', async ({ pedir, assert, contexto }) => {
      const r = await pedir('PUT', `/admin/usuarios/${contexto.id}/roles`, { token: contexto.admin, cuerpo: { roles: ['EMPLEADO'] } });
      assert.equal(r.estado, 200);
      assert.deepEqual(r.cuerpo.roles, ['EMPLEADO']);
    }],
    ['el administrador no puede quitarse su rol ni desactivarse', async ({ pedir, assert, contexto }) => {
      const roles = await pedir('PUT', `/admin/usuarios/${contexto.idAdmin}/roles`, { token: contexto.admin, cuerpo: { roles: ['EMPLEADO'] } });
      assert.equal(roles.estado, 422);
      const estado = await pedir('PATCH', `/admin/usuarios/${contexto.idAdmin}/estado`, { token: contexto.admin, cuerpo: { estado: 'DESACTIVADO' } });
      assert.equal(estado.estado, 422);
    }],
    ['desactivar corta la sesión de inmediato y bloquea el ingreso (AD53)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('PATCH', `/admin/usuarios/${contexto.id}/estado`, { token: contexto.admin, cuerpo: { estado: 'DESACTIVADO' } });
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.estado, 'DESACTIVADO');
      assert.equal((await pedir('GET', '/usuarios/me', { token: contexto.tokenEquipo })).estado, 401);
      const login = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Clave2026' } });
      assert.equal(login.cuerpo.error.codigo, 'CREDENCIALES_INVALIDAS');
    }],
    ['reactivar devuelve el acceso', async ({ pedir, assert, contexto }) => {
      await pedir('PATCH', `/admin/usuarios/${contexto.id}/estado`, { token: contexto.admin, cuerpo: { estado: 'ACTIVO' } });
      const login = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Clave2026' } });
      assert.equal(login.estado, 200);
    }],
    ['una cuenta inexistente responde 404', async ({ pedir, assert, contexto }) => {
      assert.equal((await pedir('GET', '/admin/usuarios/999999999', { token: contexto.admin })).estado, 404);
      assert.equal((await pedir('GET', '/admin/usuarios/abc', { token: contexto.admin })).estado, 400);
    }],
    ['limpieza: borra la cuenta de prueba', async ({ pool, contexto }) => {
      await pool.query('DELETE FROM usuario WHERE id_usuario = ?', [contexto.id]);
    }],
  ],
];
