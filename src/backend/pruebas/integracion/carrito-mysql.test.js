import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import { crearApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { consultar, consultarUno, pool } from '../../src/config/db.js';
import { commercialDate } from '../../src/modulos/carrito/commercial-date.js';
import { createCartRepository } from '../../src/modulos/carrito/repositorio.js';
import {
  adquirirBloqueoCarrito,
  leerParaCheckout,
  liberarBloqueoCarrito,
  vaciar,
} from '../../src/modulos/carrito/servicio.js';
import { verificarInstanciaCarrito } from './instancia-carrito.js';

test('carrito real: JWT, aislamiento, persistencia, transacciones y totales', async () => {
  const usuarios = [];
  const promociones = [];
  let producto;
  let servidor;
  try {
    await verificarInstanciaCarrito();
    servidor = crearApp().listen(0, '127.0.0.1');
    await new Promise((resolve) => servidor.once('listening', resolve));
    const base = 'http://127.0.0.1:' + servidor.address().port + '/api';
    async function pedir(ruta, estado, { token, method = 'GET', body } = {}) {
      const r = await fetch(base + ruta, {
        method,
        headers: {
          ...(body && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: 'Bearer ' + token }),
        },
        body: body && JSON.stringify(body),
      });
      if (Array.isArray(estado)) {
        assert.ok(estado.includes(r.status));
        await r.arrayBuffer();
        return r.status;
      }
      assert.equal(r.status, estado, method + ' ' + ruta);
      return r.status === 204 ? undefined : r.json();
    }
    const marca = randomUUID();
    const contrasena = 'Prueba' + marca;
    async function registrar(n) {
      const correo = n + '-' + marca + '@example.test';
      const r = await pedir('/auth/registro', 201, {
        method: 'POST',
        body: {
          nombre: 'Cliente ' + n,
          correo,
          contrasena,
          confirmacion: contrasena,
        },
      });
      usuarios.push(r.usuario.id);
      return { ...r, correo };
    }
    const a = await registrar('uno');
    const b = await registrar('dos');
    const admin = await registrar('personal');
    await consultar('DELETE FROM usuario_rol WHERE id_usuario = ?', [
      admin.usuario.id,
    ]);
    await consultar(
      "INSERT INTO usuario_rol SELECT ?, id_rol FROM rol WHERE nombre = 'ADMINISTRADOR'",
      [admin.usuario.id],
    );
    await consultar(
      "INSERT INTO usuario_rol SELECT ?, id_rol FROM rol WHERE nombre = 'EMPLEADO'",
      [b.usuario.id],
    );
    await pedir('/carrito', 401);
    await pedir('/carrito', 401, { token: 'jwt-invalido' });
    const expirado = jwt.sign(
      { sub: String(a.usuario.id) },
      config.jwt.secreto,
      { expiresIn: -1, jwtid: randomUUID() },
    );
    assert.equal(
      (await pedir('/carrito', 401, { token: expirado })).error.codigo,
      'SESION_EXPIRADA',
    );
    const inseguro = jwt.sign({ sub: '9007199254740993' }, config.jwt.secreto, {
      expiresIn: 60,
      jwtid: randomUUID(),
    });
    await pedir('/carrito', 401, { token: inseguro });
    await pedir('/carrito', 403, admin);
    assert.deepEqual((await pedir('/carrito', 200, b)).items, []);
    assert.equal(
      await consultarUno(
        'SELECT id_carrito FROM carrito WHERE id_usuario = ?',
        [b.usuario.id],
      ),
      null,
    );
    await consultar(
      "UPDATE usuario SET estado = 'DESACTIVADO' WHERE id_usuario = ?",
      [b.usuario.id],
    );
    await pedir('/carrito', 401, b);
    await consultar(
      "UPDATE usuario SET estado = 'ACTIVO' WHERE id_usuario = ?",
      [b.usuario.id],
    );

    const cat = await consultarUno(
      'SELECT id_categoria FROM categoria ORDER BY id_categoria LIMIT 1',
    );
    producto = (
      await consultar(
        "INSERT INTO producto (id_categoria,nombre,descripcion,precio,fecha_ingreso) VALUES (?, ?, 'Prueba', '0.05', CURRENT_DATE)",
        [cat.id_categoria, marca],
      )
    ).insertId;
    const productoId = String(producto);
    const agregar = (sesion, cantidad, estado = 200, extra = {}) =>
      pedir('/carrito/items', estado, {
        ...sesion,
        method: 'POST',
        body: { productoId, cantidad, ...extra },
      });
    await agregar(a, 1, 409);
    await consultar(
      'INSERT INTO inventario (id_producto,stock_actual) VALUES (?, 4)',
      [producto],
    );
    for (const cantidad of [0, -1, 1.5, '1', 2147483648])
      await agregar(a, cantidad, 400);
    await agregar(a, 1, 400, { usuarioId: b.usuario.id });
    await pedir('/carrito?usuarioId=' + b.usuario.id, 400, a);

    const hoy = commercialDate(new Date());
    for (const [pct, vigente] of [
      ['50.00', true],
      ['50.00', true],
      ['20.00', true],
      ['80.00', false],
    ]) {
      const desde = vigente ? hoy : '2020-01-01';
      const promocion = (
        await consultar(
          'INSERT INTO promocion (descripcion,porcentaje_descuento,fecha_inicio,fecha_fin) VALUES (?,?,?,?)',
          [marca, pct, desde, desde],
        )
      ).insertId;
      promociones.push(promocion);
      await consultar('INSERT INTO producto_promocion VALUES (?,?)', [
        producto,
        promocion,
      ]);
    }
    await Promise.all([agregar(a, 1), agregar(a, 1), agregar(b, 1)]);
    let carro = await pedir('/carrito', 200, a);
    assert.equal(carro.items.length, 1);
    const id = carro.items[0].id;
    assert.equal(carro.items[0].promocion.id, String(promociones[0]));
    assert.deepEqual(
      [carro.items[0].precioUnitarioVigente, carro.total, carro.descuentoTotal],
      ['0.03', '0.06', '0.04'],
    );
    const ruta = '/carrito/items/' + id;
    await pedir(ruta, 404, { ...b, method: 'PUT', body: { cantidad: 3 } });
    await pedir(ruta, 404, { ...b, method: 'DELETE' });
    await agregar(a, 3, 409);
    await pedir(ruta, 409, { ...a, method: 'PUT', body: { cantidad: 5 } });
    await Promise.all(
      [2, 3].map((cantidad) =>
        pedir(ruta, 200, { ...a, method: 'PUT', body: { cantidad } }),
      ),
    );
    carro = await pedir('/carrito', 200, a);
    assert.ok([2, 3].includes(carro.items[0].cantidad));
    assert.equal(
      (
        await consultarUno(
          'SELECT stock_actual FROM inventario WHERE id_producto=?',
          [producto],
        )
      ).stock_actual,
      4,
    );

    const repositorio = createCartRepository(pool);
    await assert.rejects(
      repositorio.transaction(String(a.usuario.id), async (ops) => {
        const line = await ops.findOwnLine(id);
        await ops.updateLine(line.cartId, id, 4);
        throw new Error('fallo de prueba');
      }),
      { codigo: 'SERVICIO_NO_DISPONIBLE' },
    );
    assert.equal(
      (await pedir('/carrito', 200, a)).items[0].cantidad,
      carro.items[0].cantidad,
    );
    const bloqueo = await consultarUno(
      "SELECT IS_FREE_LOCK(SHA2(CONCAT('aroma-carrito:', DATABASE(), ':', ?), 256)) AS libre",
      [a.usuario.id],
    );
    assert.equal(bloqueo.libre, 1);

    async function checkout(sesion, trabajo) {
      const conexion = await pool.getConnection();
      const idUsuario = Number(sesion.usuario.id);
      try {
        assert.equal(await adquirirBloqueoCarrito(conexion, idUsuario), true);
        await conexion.beginTransaction();
        try {
          await trabajo(conexion, idUsuario);
        } catch (error) {
          await conexion.rollback();
          assert.equal(await liberarBloqueoCarrito(conexion, String(idUsuario)), true);
          throw error;
        }
        await conexion.commit();
        assert.equal(await liberarBloqueoCarrito(conexion, String(idUsuario)), true);
      } finally {
        conexion.destroy();
      }
    }

    const leer = (sesion) => checkout(sesion, leerParaCheckout);
    const verificarLectura = (esperado) =>
      checkout(a, async (conexion, idUsuario) => {
        assert.deepEqual(await leerParaCheckout(conexion, idUsuario), esperado);
        assert.deepEqual(await leerParaCheckout(conexion, String(idUsuario)), esperado);
      });

    await verificarLectura(carro);
    await assert.rejects(leer(admin), { codigo: 'CARRITO_VACIO' });
    await consultar('UPDATE inventario SET stock_actual = 1 WHERE id_producto = ?', [producto]);
    await assert.rejects(leer(a), { codigo: 'STOCK_INSUFICIENTE' });
    await consultar('UPDATE inventario SET stock_actual = 4 WHERE id_producto = ?', [producto]);
    await consultar(
      'UPDATE promocion SET porcentaje_descuento = 60 WHERE id_promocion = ?',
      [promociones[2]],
    );
    await consultar("UPDATE producto SET precio = '0.10' WHERE id_producto = ?", [producto]);
    await checkout(a, async (conexion, idUsuario) => {
      const { items } = await leerParaCheckout(conexion, idUsuario);
      assert.equal(items[0].promocion.id, String(promociones[2]));
      assert.equal(items[0].precioUnitarioVigente, '0.04');
    });
    const stockAntes = await consultarUno(
      'SELECT stock_actual FROM inventario WHERE id_producto = ?', [producto],
    );
    for (const porcentaje of ['100.00', '99.99']) {
      await consultar(
        'UPDATE promocion SET porcentaje_descuento = ? WHERE id_promocion = ?',
        [porcentaje, promociones[2]],
      );
      const antes = await pedir('/carrito', 200, a);
      assert.equal(antes.items[0].precioUnitarioVigente, '0.00');
      await assert.rejects(leer(a), { estado: 409, codigo: 'PRECIO_NETO_INVALIDO' });
      assert.deepEqual(await pedir('/carrito', 200, a), antes);
      assert.deepEqual(await consultarUno(
        'SELECT stock_actual FROM inventario WHERE id_producto = ?', [producto],
      ), stockAntes);
    }
    await consultar(
      'UPDATE promocion SET porcentaje_descuento = 60 WHERE id_promocion = ?',
      [promociones[2]],
    );
    const carroB = await pedir('/carrito', 200, b);
    await assert.rejects(
      checkout(a, async (conexion, idUsuario) => {
        await vaciar(conexion, idUsuario);
        await assert.rejects(leerParaCheckout(conexion, idUsuario), { codigo: 'CARRITO_VACIO' });
        const ocupada = await pedir(ruta, 409, { ...a, method: 'PUT', body: { cantidad: 1 } });
        assert.equal(ocupada.error.codigo, 'CARRITO_OCUPADO');
        throw new Error('revertir checkout');
      }),
      { message: 'revertir checkout' },
    );
    assert.equal((await pedir('/carrito', 200, a)).items[0].cantidad, carro.items[0].cantidad);
    await pedir(ruta, 200, { ...a, method: 'PUT', body: { cantidad: 2 } });
    await checkout(a, vaciar);
    await assert.rejects(leer(a), { codigo: 'CARRITO_VACIO' });
    assert.deepEqual(await pedir('/carrito', 200, b), carroB);
    await agregar(a, 2);
    const rutaNueva = '/carrito/items/' + (await pedir('/carrito', 200, a)).items[0].id;

    await consultar(
      "UPDATE producto SET precio='9999999999.99', estado='INACTIVO' WHERE id_producto=?",
      [producto],
    );
    await assert.rejects(leer(a), { codigo: 'NO_ENCONTRADO' });
    await agregar(a, 1, 404);
    const inactivo = await pedir('/carrito', 200, a);
    assert.equal(inactivo.items[0].precioUnitario, '9999999999.99');
    assert.equal(inactivo.items[0].disponibilidad, 'INACTIVO');
    assert.equal(inactivo.puedeConfirmar, false);
    await pedir('/auth/logout', 204, { ...a, method: 'POST' });
    await pedir('/carrito', 401, a);
    const nueva = await pedir('/auth/login', 200, {
      method: 'POST',
      body: { correo: a.correo, contrasena },
    });
    assert.deepEqual(await pedir('/carrito', 200, nueva), inactivo);
    assert.deepEqual(
      (
        await pedir(rutaNueva, 200, {
          ...nueva,
          method: 'PUT',
          body: { cantidad: 0 },
        })
      ).items,
      [],
    );
    const ajena = (await pedir('/carrito', 200, b)).items[0].id;
    const bajas = await Promise.all(
      Array.from({ length: 2 }, () =>
        pedir('/carrito/items/' + ajena, [200, 404], {
          ...b,
          method: 'DELETE',
        }),
      ),
    );
    assert.deepEqual(bajas.sort(), [200, 404]);
    assert.deepEqual((await pedir('/carrito', 200, b)).items, []);
  } finally {
    try {
      for (const id of usuarios)
        await consultar('DELETE FROM usuario WHERE id_usuario=?', [id]);
      if (producto) {
        await consultar('DELETE FROM inventario WHERE id_producto=?', [
          producto,
        ]);
        await consultar('DELETE FROM producto WHERE id_producto=?', [producto]);
      }
      for (const id of promociones)
        await consultar('DELETE FROM promocion WHERE id_promocion=?', [id]);
    } finally {
      if (servidor) await new Promise((resolve) => servidor.close(resolve));
      await pool.end();
    }
  }
});
