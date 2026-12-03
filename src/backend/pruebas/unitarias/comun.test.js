import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { ErrorApi, errores } from '../../src/comun/errores.js';
import { validar, contrasena, correo } from '../../src/comun/validar.js';

test('ErrorApi produce el formato común', () => {
  const error = errores.validacion([{ campo: 'correo', mensaje: 'No válido' }]);
  assert.equal(error.estado, 400);
  assert.deepEqual(error.aJson(), {
    error: { codigo: 'VALIDACION', mensaje: 'Revisa los datos enviados.', detalles: [{ campo: 'correo', mensaje: 'No válido' }] },
  });
  assert.deepEqual(errores.noEncontrado().aJson(), { error: { codigo: 'NO_ENCONTRADO', mensaje: 'El recurso solicitado no existe.' } });
});

test('RN-30: el mensaje de credenciales inválidas no menciona si el correo existe', () => {
  const { mensaje } = errores.credencialesInvalidas().aJson().error;
  assert.doesNotMatch(mensaje, /no existe|no registrado|no encontrado/i);
});

test('RN-02: la contraseña exige 8 caracteres, una letra y un número', () => {
  assert.equal(contrasena.safeParse('abc12345').success, true);
  assert.equal(contrasena.safeParse('abc1234').success, false);
  assert.equal(contrasena.safeParse('abcdefgh').success, false);
  assert.equal(contrasena.safeParse('12345678').success, false);
});

test('el correo se normaliza a minúsculas y sin espacios', () => {
  assert.equal(correo.parse('  Ana@Correo.COM '), 'ana@correo.com');
  assert.equal(correo.safeParse('ana@').success, false);
});

test('validar() responde con un detalle por campo', () => {
  const middleware = validar({ body: z.object({ correo, nombre: z.string().min(1, 'El nombre es obligatorio.') }) });
  let recibido;
  middleware({ body: { correo: 'x', nombre: '' } }, {}, (e) => (recibido = e));
  assert.ok(recibido instanceof ErrorApi);
  assert.deepEqual(recibido.detalles.map((d) => d.campo).sort(), ['correo', 'nombre']);

  const req = { body: { correo: ' A@B.co ', nombre: 'Ana' } };
  middleware(req, {}, (e) => assert.equal(e, undefined));
  assert.equal(req.body.correo, 'a@b.co');
});
