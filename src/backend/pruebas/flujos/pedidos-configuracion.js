const login = (pedir, correo) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: process.env.DEMO_CONTRASENA } });
const sello = `Humo zona ${Date.now()}`;

export default [
  'Pedidos: configuración de entregas del administrador (AD70)',
  [
    ['solo el administrador configura zonas y franjas', async ({ pedir, assert, contexto }) => {
      const admin = await login(pedir, 'admin@aromaderosas.com');
      const cliente = await login(pedir, 'cliente@aromaderosas.com');
      assert.equal(admin.estado, 200, '¿Corrió npm run db:usuarios-demo?');
      Object.assign(contexto, { admin: admin.cuerpo.token, cliente: cliente.cuerpo.token });
      assert.equal((await pedir('GET', '/admin/zonas', { token: contexto.cliente })).estado, 403);
      assert.equal((await pedir('POST', '/admin/franjas', { token: contexto.cliente, cuerpo: {} })).estado, 403);
      const franjas = await pedir('GET', '/admin/franjas', { token: contexto.admin });
      assert.equal(franjas.estado, 200);
      assert.equal(typeof franjas.cuerpo[0].pedidosPendientes, 'number');
    }],
    ['RN-23 crea una zona, rechaza el nombre repetido y la desactiva', async ({ pedir, assert, contexto }) => {
      const creada = await pedir('POST', '/admin/zonas', { token: contexto.admin, cuerpo: { nombre: sello } });
      assert.equal(creada.estado, 201, JSON.stringify(creada.cuerpo));
      assert.equal(creada.cuerpo.estado, 'ACTIVA');
      contexto.zona = creada.cuerpo.id;
      const repetida = await pedir('POST', '/admin/zonas', { token: contexto.admin, cuerpo: { nombre: sello.toUpperCase() } });
      assert.equal(repetida.estado, 409);
      assert.equal(repetida.cuerpo.error.detalles[0].campo, 'nombre');
      const visibles = async () => (await pedir('GET', '/zonas', { token: contexto.cliente })).cuerpo.map((z) => z.id);
      assert.ok((await visibles()).includes(contexto.zona), 'El checkout ofrece la zona activa');
      const inactiva = await pedir('PUT', `/admin/zonas/${contexto.zona}`, { token: contexto.admin, cuerpo: { nombre: sello, estado: 'INACTIVA' } });
      assert.equal(inactiva.cuerpo.estado, 'INACTIVA');
      assert.ok(!(await visibles()).includes(contexto.zona), 'El checkout ya no ofrece la zona inactiva');
    }],
    ['RN-24 crea una franja con cupo y no deja otra activa que se cruce', async ({ pedir, assert, contexto }) => {
      const creada = await pedir('POST', '/admin/franjas', { token: contexto.admin, cuerpo: { horaInicio: '22:00', horaFin: '23:00', cupoMaximo: 4 } });
      assert.equal(creada.estado, 201, JSON.stringify(creada.cuerpo));
      assert.equal(creada.cuerpo.horaInicio, '22:00:00');
      contexto.franja = creada.cuerpo.id;
      const cruce = await pedir('POST', '/admin/franjas', { token: contexto.admin, cuerpo: { horaInicio: '22:30', horaFin: '23:30', cupoMaximo: 4 } });
      assert.equal(cruce.estado, 409);
      assert.match(cruce.cuerpo.error.mensaje, /Se cruza con la franja 22:00 – 23:00/);
      const igual = await pedir('POST', '/admin/franjas', { token: contexto.admin, cuerpo: { horaInicio: '22:00', horaFin: '23:00', cupoMaximo: 2 } });
      assert.equal(igual.estado, 409);
      const invalida = await pedir('POST', '/admin/franjas', { token: contexto.admin, cuerpo: { horaInicio: '23:00', horaFin: '22:00', cupoMaximo: 2 } });
      assert.equal(invalida.estado, 400);
    }],
    ['edita el cupo y al desactivarla deja de ofrecerse en el checkout', async ({ pedir, assert, contexto }) => {
      const datos = { horaInicio: '22:00', horaFin: '23:00', cupoMaximo: 9, estado: 'ACTIVA' };
      const editada = await pedir('PUT', `/admin/franjas/${contexto.franja}`, { token: contexto.admin, cuerpo: datos });
      assert.equal(editada.cuerpo.cupoMaximo, 9);
      const fecha = '2099-08-01';
      const ofrecidas = async () => (await pedir('GET', `/franjas?fecha=${fecha}`, { token: contexto.cliente })).cuerpo.map((f) => f.id);
      assert.ok((await ofrecidas()).includes(contexto.franja));
      await pedir('PUT', `/admin/franjas/${contexto.franja}`, { token: contexto.admin, cuerpo: { ...datos, estado: 'INACTIVA' } });
      assert.ok(!(await ofrecidas()).includes(contexto.franja));
      assert.equal((await pedir('PUT', '/admin/franjas/9999', { token: contexto.admin, cuerpo: datos })).estado, 404);
    }],
    ['limpieza: borra la zona y la franja de prueba', async ({ pool, contexto }) => {
      if (contexto.zona) await pool.execute('DELETE FROM zona WHERE id_zona = ?', [contexto.zona]);
      if (contexto.franja) await pool.execute('DELETE FROM franja_horaria WHERE id_franja_horaria = ?', [contexto.franja]);
    }],
  ],
];
