import { crearApp } from './app.js';
import { config } from './config/env.js';
import { verificarConexion } from './config/db.js';

const app = crearApp();

try {
  await verificarConexion();
  console.log(`[db] Conectado a MySQL ${config.db.host}:${config.db.puerto}/${config.db.nombre}`);
} catch (error) {
  console.warn(`[db] No se pudo conectar a MySQL (${error.code ?? error.message}).`);
  console.warn('[db] ¿Está corriendo el contenedor? Ejecute: docker compose up -d');
}

app.listen(config.puerto, () => {
  console.log(`[api] Escuchando en http://localhost:${config.puerto}/api`);
});
