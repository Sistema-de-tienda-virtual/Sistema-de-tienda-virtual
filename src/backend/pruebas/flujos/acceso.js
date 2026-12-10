const sello = Date.now();
const correo = `cliente.${sello}@prueba.com`;
const clave = 'Clave2026';

export default [
  'Acceso: HU-001 a HU-005',
  [
    ['HU-001 rechaza una contraseña sin número (RN-02)', async ({ pedir, assert }) => {
      const r = await pedir('POST', '/auth/registro', { cuerpo: { nombre: 'Ana', correo, contrasena: 'solotexto', confirmacion: 'solotexto' } });
      assert.equal(r.estado, 400);
      assert.ok(r.cuerpo.error.detalles.some((d) => d.campo === 'contrasena'));
    }],
    ['HU-001 rechaza confirmación distinta', async ({ pedir, assert }) => {
      const r = await pedir('POST', '/auth/registro', { cuerpo: { nombre: 'Ana', correo, contrasena: clave, confirmacion: 'Otra2026' } });
      assert.equal(r.estado, 400);
      assert.equal(r.cuerpo.error.detalles[0].campo, 'confirmacion');
    }],
    ['HU-001 registra la cuenta con rol CLIENTE (RN-03) y hash bcrypt (RN-04)', async ({ pedir, assert, pool, contexto }) => {
      const r = await pedir('POST', '/auth/registro', { cuerpo: { nombre: ' Ana Prueba ', correo: correo.toUpperCase(), contrasena: clave, confirmacion: clave } });
      assert.equal(r.estado, 201, JSON.stringify(r.cuerpo));
      assert.deepEqual(r.cuerpo.usuario.roles, ['CLIENTE']);
      assert.equal(r.cuerpo.usuario.correo, correo);
      assert.equal(r.cuerpo.usuario.nombre, 'Ana Prueba');
      assert.ok(r.cuerpo.token);
      const [[fila]] = await pool.query('SELECT contrasena_hash FROM usuario WHERE correo = ?', [correo]);
      assert.match(fila.contrasena_hash, /^\$2[aby]\$10\$/);
      contexto.idUsuario = r.cuerpo.usuario.id;
    }],
    ['HU-001 no permite un correo repetido aunque cambien mayúsculas (RN-01)', async ({ pedir, assert }) => {
      const r = await pedir('POST', '/auth/registro', { cuerpo: { nombre: 'Otra', correo: correo.replace('cliente', 'CLIENTE'), contrasena: clave, confirmacion: clave } });
      assert.equal(r.estado, 409);
    }],
    ['HU-002 inicia sesión y devuelve todos los roles', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: clave } });
      assert.equal(r.estado, 200);
      assert.deepEqual(r.cuerpo.usuario.roles, ['CLIENTE']);
      contexto.token = r.cuerpo.token;
    }],
    ['HU-002 el mismo mensaje para correo inexistente y contraseña errada (RN-30)', async ({ pedir, assert }) => {
      const a = await pedir('POST', '/auth/login', { cuerpo: { correo: `nadie.${sello}@prueba.com`, contrasena: 'x' } });
      const b = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Errada123' } });
      assert.equal(a.estado, 401);
      assert.equal(b.estado, 401);
      assert.deepEqual(a.cuerpo, b.cuerpo);
      assert.equal(a.cuerpo.error.codigo, 'CREDENCIALES_INVALIDAS');
    }],
    ['GET /usuarios/me sin token responde 401', async ({ pedir, assert }) => {
      const r = await pedir('GET', '/usuarios/me');
      assert.equal(r.estado, 401);
      assert.equal(r.cuerpo.error.codigo, 'NO_AUTENTICADO');
    }],
    ['HU-004 consulta y edita el perfil', async ({ pedir, assert, contexto }) => {
      const r = await pedir('GET', '/usuarios/me', { token: contexto.token });
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.correo, correo);
      const e = await pedir('PUT', '/usuarios/me', { token: contexto.token, cuerpo: { nombre: 'Ana María', correo } });
      assert.equal(e.estado, 200);
      assert.equal(e.cuerpo.nombre, 'Ana María');
    }],
    ['HU-004 no permite tomar el correo de otra cuenta (RN-33)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('PUT', '/usuarios/me', { token: contexto.token, cuerpo: { nombre: 'Ana', correo: 'admin@aromaderosas.com' } });
      assert.equal(r.estado, 409);
      assert.equal(r.cuerpo.error.detalles[0].campo, 'correo');
    }],
    ['HU-004 cambia la contraseña verificando la actual', async ({ pedir, assert, contexto }) => {
      const mal = await pedir('PUT', '/usuarios/me/contrasena', { token: contexto.token, cuerpo: { actual: 'Errada123', nueva: 'Nueva2026', confirmacion: 'Nueva2026' } });
      assert.equal(mal.estado, 400);
      const bien = await pedir('PUT', '/usuarios/me/contrasena', { token: contexto.token, cuerpo: { actual: clave, nueva: 'Nueva2026', confirmacion: 'Nueva2026' } });
      assert.equal(bien.estado, 200);
      const login = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Nueva2026' } });
      assert.equal(login.estado, 200);
    }],
    ['HU-003 cerrar sesión invalida el token en el servidor (RN-32)', async ({ pedir, assert, contexto }) => {
      const r = await pedir('POST', '/auth/logout', { token: contexto.token });
      assert.equal(r.estado, 204);
      const despues = await pedir('GET', '/usuarios/me', { token: contexto.token });
      assert.equal(despues.estado, 401);
    }],
    ['HU-002 bloquea la cuenta tras 5 intentos fallidos (RN-31, A05)', async ({ pedir, assert, pool }) => {
      for (let i = 1; i <= 4; i++) {
        const r = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: `Errada${i}x` } });
        assert.equal(r.estado, 401, `intento ${i}`);
      }
      const quinto = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Errada5x' } });
      assert.equal(quinto.estado, 423);
      assert.equal(quinto.cuerpo.error.codigo, 'CUENTA_BLOQUEADA');
      // Ni siquiera la contraseña correcta entra mientras dure el bloqueo.
      const correcta = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Nueva2026' } });
      assert.equal(correcta.estado, 423);
      const [[u]] = await pool.query('SELECT estado, bloqueado_hasta FROM usuario WHERE correo = ?', [correo]);
      assert.equal(u.estado, 'BLOQUEADO');
      assert.ok(u.bloqueado_hasta);
    }],
    ['HU-002 al vencer el bloqueo la cuenta vuelve a entrar', async ({ pedir, assert, pool }) => {
      await pool.query('UPDATE usuario SET bloqueado_hasta = NOW() - INTERVAL 1 MINUTE WHERE correo = ?', [correo]);
      const r = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Nueva2026' } });
      assert.equal(r.estado, 200);
    }],
    ['HU-005 la solicitud responde igual exista o no el correo (RN-05)', async ({ pedir, assert, contexto }) => {
      const existe = await pedir('POST', '/auth/recuperar', { cuerpo: { correo } });
      const noExiste = await pedir('POST', '/auth/recuperar', { cuerpo: { correo: `nadie.${sello}@prueba.com` } });
      assert.equal(existe.estado, 202);
      assert.equal(noExiste.estado, 202);
      assert.equal(existe.cuerpo.mensaje, noExiste.cuerpo.mensaje);
      contexto.enlace = existe.cuerpo.enlaceDesarrollo;
      assert.ok(contexto.enlace, 'Con RECUPERACION_MOSTRAR_ENLACE=true la respuesta trae el enlace');
    }],
    ['HU-005 guarda el hash del token y vence a los 30 minutos (RN-34)', async ({ assert, pool, contexto }) => {
      const token = new URL(contexto.enlace).searchParams.get('token');
      const [[fila]] = await pool.query(
        `SELECT token, TIMESTAMPDIFF(MINUTE, fecha_generacion, fecha_expiracion) AS minutos
           FROM recuperacion_contrasena WHERE id_usuario = ? AND utilizado = FALSE`,
        [contexto.idUsuario],
      );
      assert.notEqual(fila.token, token);
      assert.equal(fila.minutos, 30);
      contexto.tokenRecuperacion = token;
    }],
    ['HU-005 restablece la contraseña y el enlace no se puede reutilizar (RN-35)', async ({ pedir, assert, contexto }) => {
      const token = contexto.tokenRecuperacion;
      assert.equal((await pedir('GET', `/auth/recuperar/${token}`)).estado, 200);
      const r = await pedir('POST', '/auth/restablecer', { cuerpo: { token, contrasena: 'Otra2026', confirmacion: 'Otra2026' } });
      assert.equal(r.estado, 200);
      const otraVez = await pedir('POST', '/auth/restablecer', { cuerpo: { token, contrasena: 'Otra2027', confirmacion: 'Otra2027' } });
      assert.equal(otraVez.estado, 422);
      assert.equal(otraVez.cuerpo.error.codigo, 'ENLACE_INVALIDO');
      assert.equal((await pedir('GET', `/auth/recuperar/${token}`)).estado, 422);
      const login = await pedir('POST', '/auth/login', { cuerpo: { correo, contrasena: 'Otra2026' } });
      assert.equal(login.estado, 200);
    }],
    ['HU-005 por cuenta: espera entre solicitudes y máximo por hora, con la misma respuesta', async ({ pedir, assert, pool, contexto }) => {
      const contar = async () => (await pool.query('SELECT COUNT(*) AS n FROM recuperacion_contrasena WHERE id_usuario = ?', [contexto.idUsuario]))[0][0].n;
      const antes = await contar();
      const seguida = await pedir('POST', '/auth/recuperar', { cuerpo: { correo } });
      assert.equal(seguida.estado, 202, 'La respuesta no revela el límite');
      assert.equal(seguida.cuerpo.enlaceDesarrollo, undefined, 'Dentro de la espera no se crea enlace');
      assert.equal(await contar(), antes);
      // Las solicitudes anteriores quedan fuera de la espera y de la hora.
      await pool.query('UPDATE recuperacion_contrasena SET fecha_generacion = fecha_generacion - INTERVAL 2 HOUR WHERE id_usuario = ?', [contexto.idUsuario]);
    }],
    ['HU-005 un enlace vencido se rechaza (A09)', async ({ pedir, assert, pool, contexto }) => {
      const r = await pedir('POST', '/auth/recuperar', { cuerpo: { correo } });
      const token = new URL(r.cuerpo.enlaceDesarrollo).searchParams.get('token');
      await pool.query(
        `UPDATE recuperacion_contrasena SET fecha_generacion = NOW() - INTERVAL 2 HOUR, fecha_expiracion = NOW() - INTERVAL 1 HOUR
          WHERE id_usuario = ? AND utilizado = FALSE`,
        [contexto.idUsuario],
      );
      const v = await pedir('GET', `/auth/recuperar/${token}`);
      assert.equal(v.estado, 422);
    }],
    ['Seguridad: cabeceras en todas las respuestas y 413 ante un cuerpo enorme', async ({ pedir, assert }) => {
      const { cabeceras } = await pedir('GET', '/salud');
      assert.equal(cabeceras.get('x-content-type-options'), 'nosniff');
      assert.equal(cabeceras.get('x-frame-options'), 'DENY');
      assert.equal(cabeceras.get('referrer-policy'), 'no-referrer');
      assert.match(cabeceras.get('content-security-policy') ?? '', /default-src 'none'/);
      assert.equal(cabeceras.get('x-powered-by'), null);
      const grande = await pedir('POST', '/auth/login', { crudo: JSON.stringify({ correo: 'x'.repeat(200_000) }) });
      assert.equal(grande.estado, 413);
      assert.equal(grande.cuerpo.error.codigo, 'CUERPO_DEMASIADO_GRANDE');
    }],
    ['limpieza: borra la cuenta de prueba', async ({ pool, contexto }) => {
      await pool.query('DELETE FROM usuario WHERE id_usuario = ?', [contexto.idUsuario]);
    }],
  ],
];
