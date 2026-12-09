import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { crearApp } from '../../src/app.js';
import { firmarToken } from '../../src/comun/tokens.js';
import { pool } from '../../src/config/db.js';
import { createCartService } from '../../src/modulos/carrito/servicio.js';

let servidor;
let base;
before(async () => {
  servidor = crearApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => servidor.once('listening', resolve));
  base = 'http://127.0.0.1:' + servidor.address().port + '/api/carrito';
});
after(async () => {
  await new Promise((resolve) => servidor.close(resolve));
  await pool.end();
});

const activo = { estado: 'ACTIVO', stockActual: 6 };
const item = { id: '51', cartId: '11', cantidad: 2, ...activo };
const productoId = '18446744073709551615';

function servicio({
  producto = activo,
  linea = item,
  cabecera = { id: '11' },
} = {}) {
  const escrituras = [];
  const operaciones = {
    read: async () => [],
    findCart: async () => cabecera,
    createCart: async () => {
      cabecera = { id: '11' };
      escrituras.push(['crear']);
    },
    findProduct: async () => producto,
    findOwnLine: async () => linea,
    findProductLine: async () => linea,
    insertLine: async (...argumentos) =>
      escrituras.push(['insertar', ...argumentos]),
    updateLine: async (...argumentos) =>
      escrituras.push(['actualizar', ...argumentos]),
    deleteLine: async (...argumentos) =>
      escrituras.push(['eliminar', ...argumentos]),
  };
  const carrito = createCartService({
    read: (id) => {
      assert.equal(id, '42');
      return operaciones.read();
    },
    transaction(id, trabajo) {
      assert.equal(id, '42');
      return trabajo(operaciones);
    },
  });
  return { carrito, escrituras, operaciones };
}

for (const [nombre, producto, estado, codigo] of [
  ['inexistente', null, 404, 'NO_ENCONTRADO'],
  ['inactivo', { ...activo, estado: 'INACTIVO' }, 404, 'NO_ENCONTRADO'],
  ['agotado', { ...activo, stockActual: 0 }, 409, 'STOCK_INSUFICIENTE'],
  [
    'inventario ausente',
    { ...activo, stockActual: null },
    409,
    'INVENTARIO_NO_DISPONIBLE',
  ],
  ['stock bajo', { ...activo, stockActual: 1 }, 409, 'STOCK_INSUFICIENTE'],
]) {
  test('no escribe al agregar un producto ' + nombre, async () => {
    const { carrito, escrituras } = servicio({ producto });
    await assert.rejects(carrito.add('42', { productoId, cantidad: 2 }), {
      estado,
      codigo,
    });
    assert.deepEqual(escrituras, []);
  });
}

test('crea cabecera al agregar y después suma a una sola línea', async () => {
  const nuevo = servicio({ cabecera: null, linea: null });
  await nuevo.carrito.get('42');
  assert.deepEqual(nuevo.escrituras, []);
  await nuevo.carrito.add('42', { productoId, cantidad: 2 });
  assert.deepEqual(nuevo.escrituras, [
    ['crear'],
    ['insertar', '11', productoId, 2],
  ]);
  const existente = servicio();
  await existente.carrito.add('42', { productoId, cantidad: 3 });
  assert.deepEqual(existente.escrituras, [['actualizar', '11', '51', 5]]);
  await assert.rejects(
    existente.carrito.add('42', { productoId, cantidad: 5 }),
    { codigo: 'STOCK_INSUFICIENTE' },
  );
});

test('cantidad absoluta, cero y DELETE conservan cabecera', async () => {
  const { carrito, escrituras, operaciones } = servicio();
  await carrito.change('42', '51', 5);
  await carrito.change('42', '51', 0);
  await carrito.remove('42', '51');
  assert.deepEqual(escrituras, [
    ['actualizar', '11', '51', 5],
    ['eliminar', '11', '51'],
    ['eliminar', '11', '51'],
  ]);
  assert.deepEqual(await operaciones.findCart(), { id: '11' });
});

for (const [nombre, linea, cantidad, estado] of [
  ['stock', item, 7, 409],
  ['inactivo', { ...item, estado: 'INACTIVO' }, 1, 404],
  ['sin inventario', { ...item, stockActual: null }, 1, 409],
  ['línea ausente o ajena', null, 1, 404],
]) {
  test('rechaza modificación sin escribir por ' + nombre, async () => {
    const { carrito, escrituras } = servicio({ linea });
    await assert.rejects(carrito.change('42', '51', cantidad), { estado });
    assert.deepEqual(escrituras, []);
  });
}

test('API autenticada rechaza cantidades, campos externos e IDs fuera de rango sin abrir transacción', async (t) => {
  t.mock.method(pool, 'execute', async (sql) => [
    [
      sql.includes('FROM usuario WHERE')
        ? { id: 42, estado: 'ACTIVO' }
        : { nombre: 'CLIENTE' },
    ],
  ]);
  const con = t.mock.method(pool, 'getConnection', async () =>
    assert.fail('No debe abrir conexión de escritura'),
  );
  const token = firmarToken({ id: 42, roles: ['CLIENTE'] });
  for (const [path, method, body] of [
    ...[0, -1, 1.2, 2147483648, '2'].map((cantidad) => [
      '/items',
      'POST',
      { productoId, cantidad },
    ]),
    ...[
      { precioUnitario: '1' },
      { usuarioId: '3' },
      { precio: '0' },
      { descuento: '10.00', total: '0.00' },
    ].map((extra) => ['/items', 'POST', { productoId, cantidad: 1, ...extra }]),
    ['/items/51', 'PUT', { cantidad: -1 }],
    ['/items/51', 'PUT', { cantidad: 2, productoId: '2' }],
    ['/items/18446744073709551616', 'DELETE'],
    ['/items/%zz', 'DELETE'],
    ['?usuarioId=3', 'GET'],
  ]) {
    const respuesta = await fetch(base + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
    assert.equal(respuesta.status, 400);
    assert.equal(respuesta.headers.get('Cache-Control'), 'no-store');
  }
  assert.equal(con.mock.callCount(), 0);
});
