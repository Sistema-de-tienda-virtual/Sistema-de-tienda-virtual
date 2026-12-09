import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crearApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { consultar, consultarUno, pool } from '../../src/config/db.js';

test('catálogo público sobre MySQL aislado y administración oficial', async () => {
  let servidor;
  let id;
  let categoriaVacia;
  let ocasionInactiva;
  try {
    const uuid = process.env.CATALOGO_MYSQL_UUID;
    assert.ok(
      uuid && process.env.CATALOGO_DEMO_FILE,
      'Define UUID y archivo demo de la instancia aislada.',
    );
    assert.deepEqual(
      [config.db.host, config.db.puerto, config.db.nombre, config.db.usuario],
      ['127.0.0.1', 3312, 'floristeria_db', 'floristeria_integracion'],
    );
    const instancia = await consultarUno(
      'SELECT @@server_uuid AS uuid, DATABASE() AS esquema, CURRENT_USER() AS cuenta',
    );
    assert.deepEqual(instancia, {
      uuid,
      esquema: 'floristeria_db',
      cuenta: 'floristeria_integracion@%',
    });
    assert.ok(
      (await consultarUno("SHOW SESSION STATUS LIKE 'Ssl_cipher'")).Value,
    );

    servidor = crearApp().listen(0, '127.0.0.1');
    await new Promise((resolve) => servidor.once('listening', resolve));
    const base = 'http://127.0.0.1:' + servidor.address().port + '/api';
    let token;
    async function pedir(
      ruta,
      esperado,
      { metodo = 'GET', cuerpo, admin = false } = {},
    ) {
      const respuesta = await fetch(base + ruta, {
        method: metodo,
        headers: {
          ...(cuerpo && { 'Content-Type': 'application/json' }),
          ...(admin && { Authorization: 'Bearer ' + token }),
        },
        body: cuerpo && JSON.stringify(cuerpo),
      });
      assert.equal(respuesta.status, esperado, ruta);
      return respuesta.status === 204 ? undefined : respuesta.json();
    }

    ({ token } = await pedir('/auth/login', 200, {
      metodo: 'POST',
      cuerpo: {
        correo: 'admin@aromaderosas.com',
        contrasena: readFileSync(process.env.CATALOGO_DEMO_FILE, 'utf8').trim(),
      },
    }));
    const { filtros } = await pedir('/productos', 200);
    const [categoria, otraCategoria] = filtros.categorias;
    const [ocasion, otraOcasion] = filtros.ocasiones;
    const marca = randomUUID().slice(0, 8);
    const nombre = 'Integración Órquidea %_! ' + marca;
    const producto = {
      nombre,
      descripcion: 'Descripción inicial',
      precio: 9999999999.99,
      idCategoria: Number(categoria.id),
      ocasiones: [Number(ocasion.id), Number(otraOcasion.id)],
      fechaIngreso: '2026-01-01',
      vidaUtilDias: 20,
    };
    const creado = await pedir('/admin/productos', 201, {
      admin: true,
      metodo: 'POST',
      cuerpo: { ...producto, stockInicial: 0 },
    });
    id = String(creado.id);
    assert.match(id, /^[1-9][0-9]*$/);

    const detalle = await pedir('/productos/' + id, 200);
    assert.equal(detalle.precio, '9999999999.99');
    assert.equal(detalle.disponibilidad, 'AGOTADO');
    assert.deepEqual(
      new Set(detalle.ocasiones.map((o) => o.id)),
      new Set([ocasion.id, otraOcasion.id]),
    );

    const vacia = await consultar('INSERT INTO categoria (nombre) VALUES (?)', [
      'Vacía ' + marca,
    ]);
    categoriaVacia = vacia.insertId;
    const inactiva = await consultar(
      "INSERT INTO ocasion (nombre, estado) VALUES (?, 'INACTIVA')",
      ['Inactiva ' + marca],
    );
    ocasionInactiva = inactiva.insertId;
    await consultar(
      'INSERT INTO producto_ocasion (id_producto, id_ocasion) VALUES (?, ?)',
      [id, ocasionInactiva],
    );
    assert.equal((await pedir('/productos/' + id, 200)).ocasiones.length, 2);
    const porCategoriaVacia = await pedir(
      '/productos?categoria=' + categoriaVacia,
      200,
    );
    assert.equal(porCategoriaVacia.items.length, 0);
    assert.ok(
      porCategoriaVacia.filtros.categorias.some(
        (opcion) => opcion.id === String(categoriaVacia),
      ),
    );
    assert.ok(
      !porCategoriaVacia.filtros.ocasiones.some(
        (opcion) => opcion.id === String(ocasionInactiva),
      ),
    );

    for (const parametros of [
      { busqueda: '  ORQUIDEA ' + '%_! ' + marca + '  ' },
      { busqueda: 'rquidea', categoria: categoria.id, ocasion: ocasion.id },
      { categoria: categoria.id },
      { ocasion: otraOcasion.id },
    ]) {
      const lista = await pedir(
        '/productos?' + new URLSearchParams(parametros),
        200,
      );
      assert.equal(lista.items.filter((p) => p.id === id).length, 1);
    }
    for (const parametros of [
      { busqueda: 'ORQUIDEA %_! inexistente' },
      { busqueda: marca, categoria: otraCategoria.id, ocasion: ocasion.id },
      { busqueda: marca, ocasion: String(ocasionInactiva) },
    ]) {
      assert.deepEqual(
        (await pedir('/productos?' + new URLSearchParams(parametros), 200))
          .items,
        [],
      );
    }

    await consultar(
      'UPDATE inventario SET stock_actual = 3 WHERE id_producto = ?',
      [id],
    );
    assert.equal(
      (await pedir('/productos/' + id, 200)).disponibilidad,
      'DISPONIBLE',
    );
    await consultar('DELETE FROM inventario WHERE id_producto = ?', [id]);
    assert.equal(
      (await pedir('/productos/' + id, 200)).disponibilidad,
      'INVENTARIO_NO_DISPONIBLE',
    );

    await pedir('/admin/productos/' + id, 200, {
      admin: true,
      metodo: 'PUT',
      cuerpo: { ...producto, nombre: 'Editado ' + marca, precio: 80.25 },
    });
    const editado = await pedir('/productos/' + id, 200);
    assert.deepEqual(
      [editado.nombre, editado.precio],
      ['Editado ' + marca, '80.25'],
    );
    await pedir('/admin/productos/' + id + '/estado', 200, {
      admin: true,
      metodo: 'PATCH',
      cuerpo: { estado: 'INACTIVO' },
    });
    await pedir('/productos/' + id, 404);
    assert.deepEqual(
      (await pedir('/productos?busqueda=' + marca, 200)).items,
      [],
    );
    await pedir('/productos/18446744073709551615', 404);
    await pedir('/productos/18446744073709551616', 400);
  } finally {
    try {
      if (id) {
        await consultar('DELETE FROM producto_ocasion WHERE id_producto = ?', [
          id,
        ]);
        await consultar('DELETE FROM inventario WHERE id_producto = ?', [id]);
        await consultar('DELETE FROM producto WHERE id_producto = ?', [id]);
      }
      if (categoriaVacia)
        await consultar('DELETE FROM categoria WHERE id_categoria = ?', [
          categoriaVacia,
        ]);
      if (ocasionInactiva)
        await consultar('DELETE FROM ocasion WHERE id_ocasion = ?', [
          ocasionInactiva,
        ]);
    } finally {
      if (servidor) await new Promise((resolve) => servidor.close(resolve));
      await pool.end();
    }
  }
});
