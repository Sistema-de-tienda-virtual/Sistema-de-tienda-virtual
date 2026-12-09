import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commercialDate } from '../../src/modulos/carrito/commercial-date.js';

test('HU-014: permisos, vigencia, concurrencia y rollback en MySQL aislado', async () => {
  const origen = process.env.HU014_ORIGEN;
  assert.match(origen ?? '', /^http:\/\/127\.0\.0\.1:3002$/);
  const ruta = '/admin/promociones';
  async function pedir(path, metodo = 'GET', cuerpo, token) {
    const response = await fetch(origen + '/api' + path, {
      method: metodo,
      headers: {
        ...(cuerpo && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      body: cuerpo && JSON.stringify(cuerpo),
    });
    return { estado: response.status, datos: await response.json() };
  }
  async function login(correo) {
    const resultado = await pedir('/auth/login', 'POST', { correo, contrasena: process.env.HU014_PASSWORD });
    assert.equal(resultado.estado, 200);
    return resultado.datos.token;
  }
  const admin = await login(process.env.HU014_ADMIN);
  const cliente = await login(process.env.HU014_CLIENTE);
  const hoy = commercialDate(new Date());
  const promocion = { nombre: 'Temporada', porcentaje: '25.00', inicio: hoy, fin: hoy, productos: ['1'] };
  for (const [path, metodo, cuerpo] of [[ruta, 'GET'], [ruta + '/1', 'GET'], [ruta, 'POST', promocion], [ruta + '/1', 'PUT', promocion]]) {
    assert.equal((await pedir(path, metodo, cuerpo)).estado, 401);
    assert.equal((await pedir(path, metodo, cuerpo, cliente)).estado, 403);
  }

  const porcentajesInvalidos = ['0', '100', '100.01', '0.001'];
  async function verificarPorcentajeInvalido(path, metodo, porcentaje) {
    const respuesta = await pedir(path, metodo, { ...promocion, porcentaje }, admin);
    assert.equal(respuesta.estado, 400);
    assert.deepEqual(respuesta.datos.error.detalles, [{
      campo: 'porcentaje',
      mensaje: 'Ingresa un porcentaje mayor que 0 y menor que 100 con máximo dos decimales',
    }]);
  }
  for (const porcentaje of porcentajesInvalidos) {
    await verificarPorcentajeInvalido(ruta, 'POST', porcentaje);
  }
  for (const cambio of [
    { inicio: '2026-02-30' }, { fin: '1000-01-01' }, { productos: ['999'] },
    { productos: ['1' + String.fromCharCode(10)] }, { productos: [] }, { productos: ['1', '1'] }, { nombre: ' ' },
  ]) {
    assert.equal((await pedir(ruta, 'POST', { ...promocion, ...cambio }, admin)).estado, 400);
  }
  assert.equal((await pedir('/productos/1')).datos.precio, '8000.00');
  const carritoAntes = await pedir('/carrito/items', 'POST', { productoId: '1', cantidad: 2 }, cliente);
  assert.equal(carritoAntes.estado, 200);

  const solicitudes = [
    pedir(ruta, 'POST', promocion, admin),
    pedir(ruta, 'POST', { ...promocion, nombre: 'Campaña incompatible' }, admin),
  ];
  const respuestas = await Promise.all(solicitudes);
  assert.deepEqual(respuestas.map(({ estado }) => estado).sort(), [201, 409]);
  const creada = respuestas.find(({ estado }) => estado === 201).datos;
  const error = respuestas.find(({ estado }) => estado === 409).datos.error;
  assert.equal(error.codigo, 'PROMOCIONES_SUPERPUESTAS');
  assert.deepEqual(
    error.detalles.map(({ producto, promocion, inicio, fin }) => [producto, promocion, inicio, fin]),
    [['Rosa roja', creada.nombre, hoy, hoy]],
  );
  const detalle = ruta + '/' + creada.id;
  for (const porcentaje of porcentajesInvalidos) {
    await verificarPorcentajeInvalido(detalle, 'PUT', porcentaje);
  }
  assert.deepEqual((await pedir(detalle, 'GET', undefined, admin)).datos, creada);
  assert.equal(creada.vigencia, 'ACTIVA');
  assert.equal((await pedir('/productos/1')).datos.precio, '6000.00');
  const filtrado = (await pedir('/productos?precioMin=6000&precioMax=6000&pagina=1')).datos;
  assert.equal(filtrado.paginacion.totalProductos, 1);
  assert.equal(filtrado.paginacion.totalPaginas, 1);
  assert.equal(filtrado.items[0].precio, '6000.00');
  assert.equal((await pedir('/productos?precioMin=6000&precioMax=6000&pagina=2')).datos.items.length, 0);
  const carrito = await pedir('/carrito', 'GET', undefined, cliente);
  assert.equal(carrito.estado, 200);
  assert.equal(carritoAntes.datos.total, '16000.00');
  assert.equal(carrito.datos.items[0].precioUnitarioVigente, '6000.00');
  assert.equal(carrito.datos.descuentoTotal, '4000.00');
  assert.equal(carrito.datos.total, '12000.00');

  const otra = { ...promocion, nombre: 'Segunda campaña', productos: ['2'], porcentaje: '0.01' };
  const segunda = await pedir(ruta, 'POST', otra, admin);
  assert.equal(segunda.estado, 201);
  assert.equal(segunda.datos.porcentaje, '0.01');
  const segundaEditada = await pedir(ruta + '/' + segunda.datos.id, 'PUT', { ...otra, porcentaje: '99.99' }, admin);
  assert.equal(segundaEditada.estado, 200);
  assert.equal(segundaEditada.datos.porcentaje, '99.99');
  assert.equal((await pedir(detalle, 'PUT', { ...promocion, productos: ['1', '2'] }, admin)).estado, 409);
  assert.deepEqual((await pedir(detalle, 'GET', undefined, admin)).datos, creada);

  // La instancia aislada tiene un trigger de prueba que falla al insertar la relación.
  assert.equal((await pedir(detalle, 'PUT', { ...promocion, nombre: 'Fallo de prueba' }, admin)).estado, 500);
  assert.deepEqual((await pedir(detalle, 'GET', undefined, admin)).datos, creada);
  assert.equal((await pedir(ruta, 'POST', { ...promocion, nombre: 'Fallo de prueba', inicio: '9999-01-01', fin: '9999-01-01' }, admin)).estado, 500);
  assert.equal((await pedir(ruta, 'GET', undefined, admin)).datos.length, 2);

  const editada = await pedir(detalle, 'PUT', { ...promocion, porcentaje: '0.01', inicio: '9999-01-01', fin: '9999-01-01' }, admin);
  assert.equal(editada.estado, 200);
  assert.equal(editada.datos.porcentaje, '0.01');
  assert.equal(editada.datos.vigencia, 'PROGRAMADA');
  const maxima = await pedir(ruta, 'POST', { ...promocion, porcentaje: '99.99', inicio: '9999-02-01', fin: '9999-02-01' }, admin);
  assert.equal(maxima.estado, 201);
  assert.equal(maxima.datos.porcentaje, '99.99');
  assert.equal((await pedir('/productos/1')).datos.precio, '8000.00');
  assert.equal((await pedir('/productos/1')).datos.disponibilidad, 'DISPONIBLE');
});
