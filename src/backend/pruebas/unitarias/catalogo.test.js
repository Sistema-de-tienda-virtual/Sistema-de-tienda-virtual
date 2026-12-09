import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { crearApp } from '../../src/app.js';
import { pool } from '../../src/config/db.js';

let servidor;
let base;
before(async () => {
  servidor = crearApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => servidor.once('listening', resolve));
  base = 'http://127.0.0.1:' + servidor.address().port + '/api';
});
after(async () => {
  await new Promise((resolve) => servidor.close(resolve));
  await pool.end();
});

async function pedir(ruta, estado) {
  const respuesta = await fetch(base + ruta);
  assert.equal(respuesta.status, estado, ruta);
  return respuesta.json();
}

const fila = {
  id: '18446744073709551615',
  nombre: 'Rosa',
  precio: '9999999999.99',
  categoriaId: '1',
  categoriaNombre: 'Rosas',
  stockActual: 1,
  descripcion: 'Rosa individual',
};
const opcion = { id: '1', nombre: 'Opción' };

test('listado ordenado, activo, tres estados de inventario y referentes independientes', async (t) => {
  const execute = t.mock.method(pool, 'execute', async (sql) => [
    sql.includes('FROM producto p')
      ? [1, 0, null].map((stockActual, i) => ({
          ...fila,
          id: String(i + 1),
          stockActual,
          totalProductos: 3,
        }))
      : [opcion],
  ]);
  const datos = await pedir('/productos', 200);
  assert.deepEqual(
    datos.items.map((item) => item.disponibilidad),
    ['DISPONIBLE', 'AGOTADO', 'INVENTARIO_NO_DISPONIBLE'],
  );
  assert.deepEqual(datos.filtros, {
    categorias: [opcion],
    ocasiones: [opcion],
  });
  assert.equal(datos.items[0].precio, '9999999999.99');
  const sql = execute.mock.calls.map(({ arguments: [consulta] }) => consulta);
  assert.match(
    sql[0],
    /p.estado = 'ACTIVO'[\s\S]*ORDER BY p.nombre, p.id_producto/,
  );
  assert.match(
    sql[1],
    /FROM categoria WHERE estado = 'ACTIVA' ORDER BY nombre, id_categoria/,
  );
  assert.match(
    sql[2],
    /FROM ocasion WHERE estado = 'ACTIVA' ORDER BY nombre, id_ocasion/,
  );
});

test('listado vacío conserva el contrato de opciones, incluso sin referentes', async (t) => {
  t.mock.method(pool, 'execute', async (sql) => [
    sql.includes('conteo.totalProductos')
      ? [{ id: null, totalProductos: 0 }]
      : [],
  ]);
  assert.deepEqual(await pedir('/productos', 200), {
    items: [],
    filtros: { categorias: [], ocasiones: [] },
    paginacion: {
      pagina: 1,
      cantidadPorPagina: 12,
      totalProductos: 0,
      totalPaginas: 0,
    },
  });
});

test('detalle conserva el máximo BIGINT, DECIMAL y ocasiones activas', async (t) => {
  const execute = t.mock.method(pool, 'execute', async (sql) => [
    sql.includes('FROM producto p') ? [fila] : [opcion],
  ]);
  const detalle = await pedir('/productos/' + fila.id, 200);
  assert.equal(detalle.id, fila.id);
  assert.equal(detalle.precio, fila.precio);
  assert.deepEqual(detalle.ocasiones, [opcion]);
  const parametros = execute.mock.calls.map(
    ({ arguments: [, valores] }) => valores,
  );
  assert.match(parametros[0][0], /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(parametros[0].slice(1), [fila.id]);
  assert.deepEqual(parametros[1], [fila.id]);
});

test('detalle sin ocasiones y agotado', async (t) => {
  t.mock.method(pool, 'execute', async (sql) => [
    sql.includes('FROM producto p') ? [{ ...fila, stockActual: 0 }] : [],
  ]);
  const detalle = await pedir('/productos/1', 200);
  assert.equal(detalle.disponibilidad, 'AGOTADO');
  assert.deepEqual(detalle.ocasiones, []);
});

for (const id of ['99', '80']) {
  test('detalle ausente o inactivo responde 404: ' + id, async (t) => {
    t.mock.method(pool, 'execute', async () => [[]]);
    assert.equal(
      (await pedir('/productos/' + id, 404)).error.codigo,
      'NO_ENCONTRADO',
    );
  });
}

for (const id of [
  '0',
  '-1',
  '1.2',
  '01',
  'abc',
  '18446744073709551616',
  '1%27',
  '%zz',
]) {
  test('ID inválido sin SQL: ' + id, async (t) => {
    const execute = t.mock.method(pool, 'execute', async () => [[]]);
    await pedir('/productos/' + id, 400);
    assert.equal(execute.mock.callCount(), 0);
  });
}

for (const query of [
  'busqueda=a&busqueda=b',
  'categoria=1&categoria=2',
  'ocasion=1&ocasion=2',
  'precioMin=1&precioMin=2',
  'precioMax=1&precioMax=2',
  'pagina=0',
  'pagina=-1',
  'pagina=1.5',
  'pagina=1&pagina=2',
  'pagina=2147483648',
  'pagina=99999999999999999999',
  'busqueda%5Bnombre%5D=a',
  'categoria=0',
  'categoria=01',
  'categoria=',
  'ocasion=-1',
  'ocasion=65536',
  'ocasion=1.5',
  'ocasion=2%27',
  'precioMin=-1',
  'precioMax=-0.01',
  'precioMin=01',
  'precioMin=1.234',
  'precioMin=10000000000',
  'precioMax=',
  'precioMin=' + encodeURIComponent('1'.repeat(100) + '.00'),
  'precioMin=100.01&precioMax=100.00',
  'busqueda=' + encodeURIComponent('á'.repeat(151)),
]) {
  test('consulta inválida sin SQL: ' + query.slice(0, 50), async (t) => {
    const execute = t.mock.method(pool, 'execute', async () => [[]]);
    assert.equal(
      (await pedir('/productos?' + query, 400)).error.codigo,
      'VALIDACION',
    );
    assert.equal(execute.mock.callCount(), 0);
  });
}

for (const [query, esperados] of [
  ['busqueda=%20a%25_%21%20', ['%a!%!_!!%']],
  ['busqueda=%20&categoria=2&ocasion=1', ['2', '1']],
  ['busqueda=ramo&categoria=2&ocasion=1', ['%ramo%', '2', '1']],
  [
    'busqueda=' + encodeURIComponent('á'.repeat(150)) + '&ocasion=65535',
    ['%' + 'á'.repeat(150) + '%', '65535'],
  ],
]) {
  test('criterios parametrizados: ' + query.slice(0, 50), async (t) => {
    const execute = t.mock.method(pool, 'execute', async () => [
      [{ id: null, totalProductos: 0 }],
    ]);
    await pedir('/productos?' + query, 200);
    const [sql, parametros] = execute.mock.calls[0].arguments;
    assert.match(parametros[0], /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(parametros.slice(1), [...esperados, '12', '0']);
    if (esperados.some((valor) => valor.startsWith('%')))
      assert.match(sql, /COLLATE utf8mb4_0900_ai_ci LIKE \? ESCAPE '!'/);
    if (query.includes('ocasion='))
      assert.match(
        sql,
        /EXISTS[\s\S]*po.id_ocasion = \? AND o.estado = 'ACTIVA'/,
      );
  });
}

for (const [query, esperados, condicion] of [
  ['precioMin=8000.25', ['8000.25'], 'p.precio >= CAST(? AS DECIMAL(12, 2))'],
  ['precioMax=12000', ['12000.00'], 'p.precio <= CAST(? AS DECIMAL(12, 2))'],
  [
    'precioMin=8000.25&precioMax=12000.00',
    ['8000.25', '12000.00'],
    'p.precio >= CAST(? AS DECIMAL(12, 2)) AND p.precio <= CAST(? AS DECIMAL(12, 2))',
  ],
]) {
  test(
    'filtro de precio vigente inclusivo y parametrizado: ' + query,
    async (t) => {
      const execute = t.mock.method(pool, 'execute', async () => [
        [{ id: null, totalProductos: 0 }],
      ]);
      await pedir('/productos?' + query, 200);
      const [sql, parametros] = execute.mock.calls[0].arguments;
      assert.match(
        sql,
        /ROUND\([\s\S]*COALESCE\(pv\.porcentaje_descuento, 0\)/,
      );
      assert.match(
        sql,
        new RegExp(condicion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      );
      assert.match(parametros[0], /^\d{4}-\d{2}-\d{2}$/);
      assert.deepEqual(parametros.slice(1), [...esperados, '12', '0']);
    },
  );
}

test('combina precio vigente con búsqueda, categoría y ocasión', async (t) => {
  const execute = t.mock.method(pool, 'execute', async () => [
    [{ id: null, totalProductos: 0 }],
  ]);
  await pedir(
    '/productos?busqueda=rosa&categoria=2&ocasion=1&precioMin=8000.25&precioMax=12000.00',
    200,
  );
  const [sql, parametros] = execute.mock.calls[0].arguments;
  assert.deepEqual(parametros.slice(1), [
    '%rosa%',
    '2',
    '1',
    '8000.25',
    '12000.00',
    '12',
    '0',
  ]);
  assert.match(sql, /p\.categoriaId = \?/);
  assert.match(sql, /po\.id_ocasion = \?/);
  assert.match(sql, /p\.precio >= CAST\(\? AS DECIMAL\(12, 2\)\)/);
  assert.match(sql, /p\.precio <= CAST\(\? AS DECIMAL\(12, 2\)\)/);
});

for (const ruta of [
  '/productos',
  '/productos/1',
  '/productos?busqueda=rosa&categoria=1',
]) {
  test('error de conexión sin datos internos: ' + ruta, async (t) => {
    t.mock.method(pool, 'execute', async () => {
      throw Object.assign(new Error('Detalle interno de MySQL'), {
        code: 'ECONNRESET',
      });
    });
    const { error } = await pedir(ruta, 503);
    assert.equal(error.codigo, 'SERVICIO_NO_DISPONIBLE');
    assert.doesNotMatch(error.mensaje, /Detalle interno/);
  });
}

test('los referentes sólo se publican en el listado y el detalle rechaza consultas', async (t) => {
  const execute = t.mock.method(pool, 'execute', async () => [[]]);
  await pedir('/categorias', 404);
  await pedir('/ocasiones', 404);
  await pedir('/productos/1?busqueda=x', 400);
  assert.equal(execute.mock.callCount(), 0);
});

test('pagina 29 productos del fixture con todos los filtros y conserva el total', async (t) => {
  const fixture = Array.from({ length: 29 }, (_, i) => ({
    ...fila,
    id: String(i + 1),
    nombre: 'Rosa',
  }));
  const execute = t.mock.method(pool, 'execute', async (sql, valores) => {
    if (!sql.includes('conteo.totalProductos')) return [[opcion]];
    assert.match(sql, /COUNT\(\*\) AS totalProductos FROM filtrados/);
    assert.match(
      sql,
      /FROM filtrados ORDER BY nombre, id_producto LIMIT \? OFFSET \?/,
    );
    assert.deepEqual(valores.slice(1, -2), [
      '%rosa%',
      '1',
      '1',
      '8000.00',
      '9999999999.99',
    ]);
    const [limit, offset] = valores.slice(-2).map(Number);
    const page = fixture.slice(offset, offset + limit);
    return [
      (page.length ? page : [{ id: null }]).map((row) => ({
        ...row,
        totalProductos: 29,
      })),
    ];
  });
  const ids = [];
  for (const [pagina, expected] of [
    [1, 12],
    [2, 12],
    [3, 5],
    [4, 0],
  ]) {
    const data = await pedir(
      '/productos?busqueda=rosa&categoria=1&ocasion=1&precioMin=8000&precioMax=9999999999.99&pagina=' +
        pagina,
      200,
    );
    assert.deepEqual(data.paginacion, {
      pagina,
      cantidadPorPagina: 12,
      totalProductos: 29,
      totalPaginas: 3,
    });
    assert.equal(data.items.length, expected);
    ids.push(...data.items.map(({ id }) => id));
  }
  assert.deepEqual(
    ids,
    fixture.map(({ id }) => id),
  );
  assert.equal(execute.mock.callCount(), 12);
});
