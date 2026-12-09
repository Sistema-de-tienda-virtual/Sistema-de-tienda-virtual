import assert from 'node:assert/strict';
import { config } from '../../src/config/env.js';
import { consultarUno } from '../../src/config/db.js';

export async function verificarInstanciaCarrito() {
  const uuid = process.env.CATALOGO_MYSQL_UUID;
  assert.ok(uuid, 'Define el UUID del MySQL aislado.');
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
}
