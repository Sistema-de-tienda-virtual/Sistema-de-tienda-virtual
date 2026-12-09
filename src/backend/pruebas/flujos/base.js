export default [
  'Base del proyecto',
  [
    ['GET /api/salud responde ok', async ({ pedir, assert }) => {
      const r = await pedir('GET', '/salud');
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.estado, 'ok');
    }],
    ['la base de datos tiene las 21 tablas (Fase 4 + 05-pedidos-telefono-historial.sql)', async ({ pool, assert }) => {
      const [filas] = await pool.query(
        'SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = DATABASE()',
      );
      assert.equal(filas[0].total, 21, '¿Falta aplicar 05-pedidos-telefono-historial.sql? Ver diccionario-de-datos.md, "Cambios posteriores".');
    }],
    ['una ruta inexistente responde 404 con el formato común', async ({ pedir, assert }) => {
      const r = await pedir('GET', '/no-existe');
      assert.equal(r.estado, 404);
      assert.equal(r.cuerpo.error.codigo, 'NO_ENCONTRADO');
    }],
    ['un JSON mal formado responde 400 con el formato común', async ({ pedir, assert }) => {
      const r = await pedir('POST', '/no-existe', { crudo: '{"a":' });
      assert.equal(r.estado, 400);
      assert.equal(r.cuerpo.error.codigo, 'SOLICITUD_INVALIDA');
    }],
  ],
];
