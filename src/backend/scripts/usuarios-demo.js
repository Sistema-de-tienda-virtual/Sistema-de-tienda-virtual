/**
 * Deja listas cuentas de prueba con contraseña real para el entorno local.
 *
 * Los usuarios de 02-datos-prueba.sql traen hashes ficticios, así que no se
 * puede iniciar sesión con ellos. Este script les pone una contraseña real
 * (bcrypt) y crea, si no existe, una cuenta de empleado.
 *
 * Uso:  npm run db:usuarios-demo            (usa DEMO_CONTRASENA del .env)
 *       npm run db:usuarios-demo -- OtraClave1
 *
 * Solo para desarrollo. No ejecutar contra una base de datos real.
 */
import bcrypt from 'bcryptjs';
import { pool } from '../src/config/db.js';
import { config } from '../src/config/env.js';

if (config.esProduccion) {
  console.error('Este script es solo para desarrollo.');
  process.exit(1);
}

const contrasena = process.argv[2] ?? process.env.DEMO_CONTRASENA;
if (!contrasena) {
  console.error('Falta DEMO_CONTRASENA en el .env (o pasar la contraseña como argumento).');
  process.exit(1);
}
const hash = await bcrypt.hash(contrasena, 10);

const cuentas = [
  { nombre: 'Administrador Prueba', correo: 'admin@aromaderosas.com', roles: ['ADMINISTRADOR'] },
  { nombre: 'Cliente Prueba', correo: 'cliente@aromaderosas.com', roles: ['CLIENTE'] },
  { nombre: 'Repartidor Prueba', correo: 'repartidor@aromaderosas.com', roles: ['REPARTIDOR'] },
  { nombre: 'Empleado Prueba', correo: 'empleado@aromaderosas.com', roles: ['EMPLEADO'] },
  { nombre: 'Equipo Multirol', correo: 'equipo@aromaderosas.com', roles: ['ADMINISTRADOR', 'EMPLEADO', 'REPARTIDOR'] },
];

const [rolesBd] = await pool.query('SELECT id_rol, nombre FROM rol');
const idRol = Object.fromEntries(rolesBd.map((r) => [r.nombre, r.id_rol]));

for (const cuenta of cuentas) {
  const faltantes = cuenta.roles.filter((r) => !idRol[r]);
  if (faltantes.length) {
    console.warn(`- ${cuenta.correo}: se omite, falta el rol ${faltantes.join(', ')} (¿se cargó 04-rol-empleado.sql?)`);
    continue;
  }
  await pool.query(
    `INSERT INTO usuario (nombre, correo, contrasena_hash, estado, intentos_fallidos, bloqueado_hasta)
     VALUES (?, ?, ?, 'ACTIVO', 0, NULL)
     ON DUPLICATE KEY UPDATE contrasena_hash = VALUES(contrasena_hash), estado = 'ACTIVO',
       intentos_fallidos = 0, bloqueado_hasta = NULL`,
    [cuenta.nombre, cuenta.correo, hash],
  );
  const [[usuario]] = await pool.query('SELECT id_usuario FROM usuario WHERE correo = ?', [cuenta.correo]);
  for (const rol of cuenta.roles) {
    await pool.query('INSERT IGNORE INTO usuario_rol (id_usuario, id_rol) VALUES (?, ?)', [usuario.id_usuario, idRol[rol]]);
  }
  console.log(`- ${cuenta.correo} (${cuenta.roles.join(', ')})`);
}

console.log(`\nContraseña de todas las cuentas: ${contrasena}`);
await pool.end();
