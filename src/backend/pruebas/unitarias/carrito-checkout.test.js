import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  adquirirBloqueoCarrito,
  leerParaCheckout,
  liberarBloqueoCarrito,
  vaciar,
} from '../../src/modulos/carrito/servicio.js';

test('checkout usa la misma cadena en SQL para ambos formatos de ID y conserva BIGINT', async () => {
  const consultas = [];
  const conexion = {
    async execute({ sql }, parametros) {
      consultas.push({ sql, id: parametros[0] });
      const esBloqueo = /(?:GET|RELEASE)_LOCK/.test(sql);
      return [esBloqueo ? [{ status: 1 }] : []];
    },
  };

  for (const [entrada, cadena] of [
    [2, '2'],
    ['2', '2'],
    [Number.MAX_SAFE_INTEGER, '9007199254740991'],
    ['9007199254740993', '9007199254740993'],
    ['18446744073709551615', '18446744073709551615'],
  ]) {
    assert.equal(await adquirirBloqueoCarrito(conexion, entrada), true);
    assert.equal(await liberarBloqueoCarrito(conexion, entrada), true);
    await assert.rejects(leerParaCheckout(conexion, entrada), { codigo: 'CARRITO_VACIO' });
    await vaciar(conexion, entrada);
    assert.deepEqual(consultas.slice(-4).map(({ id }) => id), [cadena, cadena, cadena, cadena]);
  }

  assert.match(consultas[0].sql, /GET_LOCK/);
  assert.deepEqual(consultas.slice(0, 4), consultas.slice(4, 8));
});

test('las cuatro funciones de checkout rechazan IDs inválidos antes de consultar', async () => {
  const conexion = { execute: () => assert.fail('No se debe ejecutar SQL') };
  const invalidos = [
    0, -1, 2.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity,
    '', '0', '-2', '+2', '02', ' 2', '2\n', '2.0', '2e0', '0x2',
    '18446744073709551616', 2n, null, undefined, true,
  ];
  for (const operacion of [adquirirBloqueoCarrito, liberarBloqueoCarrito, leerParaCheckout, vaciar]) {
    for (const id of invalidos) {
      await assert.rejects(operacion(conexion, id), { estado: 400, codigo: 'DATOS_INVALIDOS' });
    }
  }
});
