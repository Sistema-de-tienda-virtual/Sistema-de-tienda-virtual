/**
 * Carga 10 productos de demostración con foto real para el catálogo local:
 * ramos, rosas y arreglos de rosas.
 *
 * Requiere el script 06-producto-imagen.sql (columna producto.imagen_url).
 * Las fotos están en src/frontend/public/imagenes/productos/ (900x900, JPEG).
 * Todas son de dominio público (CC0), tomadas de Openverse; la fuente de cada
 * una está en el campo `fuente`.
 *
 * Es idempotente: si el producto ya existe (mismo nombre) lo actualiza; el stock
 * solo se pone al crear el inventario, para no pisar el que ya se haya movido.
 *
 * Uso:  npm run db:productos-demo
 *
 * Solo para desarrollo. No ejecutar contra una base de datos real.
 */
import { pool } from '../src/config/db.js';
import { config } from '../src/config/env.js';

if (config.esProduccion) {
  console.error('Este script es solo para desarrollo.');
  process.exit(1);
}

const STOCK_INICIAL = 15;
const UMBRAL_MINIMO = 3;

const productos = [
  {
    nombre: 'Ramo Pasión de rosas rojas',
    categoria: 'Ramos',
    precio: 95000,
    vidaUtil: 7,
    ocasiones: ['Amor y amistad', 'Aniversario'],
    imagen: 'ramo-rosas-rojas-pasion.jpg',
    descripcion: 'Ramo de rosas rojas y fucsia de tallo largo, ideal para declarar amor o celebrar un aniversario.',
    fuente: 'https://images.rawpixel.com (Red rose bouquet background, CC0)',
  },
  {
    nombre: 'Docena de rosas rojas',
    categoria: 'Rosas',
    precio: 85000,
    vidaUtil: 7,
    ocasiones: ['Amor y amistad', 'Aniversario'],
    imagen: 'docena-rosas-rojas.jpg',
    descripcion: 'Doce rosas rojas frescas envueltas en papel kraft. El clásico que nunca falla.',
    fuente: 'https://wordpress.org/photos (Close-up of fresh red roses, CC0)',
  },
  {
    nombre: 'Ramo de rosas blancas con gypsophila',
    categoria: 'Ramos',
    precio: 90000,
    vidaUtil: 7,
    ocasiones: ['Aniversario', 'Cumpleanos'],
    imagen: 'ramo-rosas-blancas.jpg',
    descripcion: 'Rosas blancas acompañadas de gypsophila y follaje verde, en envoltura de tul.',
    fuente: 'https://wordpress.org/photos (A bouquet of pale white roses, CC0)',
  },
  {
    nombre: 'Arreglo de rosas rojas con follaje',
    categoria: 'Rosas',
    precio: 70000,
    vidaUtil: 6,
    ocasiones: ['Amor y amistad', 'Cumpleanos'],
    imagen: 'arreglo-rosas-rojas-follaje.jpg',
    descripcion: 'Arreglo de rosas rojas abiertas con follaje natural, listo para regalar.',
    fuente: 'https://wordpress.org/photos (Five vibrant red roses, CC0)',
  },
  {
    nombre: 'Ramo vintage de rosas pastel',
    categoria: 'Ramos',
    precio: 120000,
    vidaUtil: 7,
    ocasiones: ['Aniversario'],
    imagen: 'ramo-rosas-vintage.jpg',
    descripcion: 'Ramo de rosas en tonos crema, lila y rosa viejo con astilbe y flores secas.',
    fuente: 'https://images.rawpixel.com (Large bouquet roses pastel colors, CC0)',
  },
  {
    nombre: 'Arreglo Atardecer de rosas',
    categoria: 'Rosas',
    precio: 110000,
    vidaUtil: 6,
    ocasiones: ['Cumpleanos', 'Aniversario'],
    imagen: 'arreglo-rosas-atardecer.jpg',
    descripcion: 'Arreglo redondo de rosas melocotón, crema y rosadas con gypsophila y follaje.',
    fuente: 'https://images.rawpixel.com (Rose arrangement, CC0)',
  },
  {
    nombre: 'Ramo de tulipanes de colores',
    categoria: 'Ramos',
    precio: 98000,
    vidaUtil: 5,
    ocasiones: ['Cumpleanos', 'Amor y amistad'],
    imagen: 'ramo-tulipanes-colores.jpg',
    descripcion: 'Tulipanes rosados, amarillos y rojos para llenar de color cualquier celebración.',
    fuente: 'https://images.rawpixel.com (Tulip bouquet background, CC0)',
  },
  {
    nombre: 'Ramo de tulipanes blancos',
    categoria: 'Ramos',
    precio: 105000,
    vidaUtil: 5,
    ocasiones: ['Aniversario'],
    imagen: 'ramo-tulipanes-blancos.jpg',
    descripcion: 'Tulipanes blancos de tallo largo, sencillos y elegantes.',
    fuente: 'https://images.rawpixel.com (White tulips bouquets wrapped brown, CC0)',
  },
  {
    nombre: 'Ramo de muscaris azules',
    categoria: 'Ramos',
    precio: 60000,
    vidaUtil: 5,
    ocasiones: ['Cumpleanos'],
    imagen: 'ramo-muscaris-azules.jpg',
    descripcion: 'Pequeño ramo de muscaris azules, una flor de primavera diferente y delicada.',
    fuente: 'https://stocksnap.io (Flowers Bouquet, CC0)',
  },
  {
    nombre: 'Ramo de novia de calas blancas',
    categoria: 'Ramos',
    precio: 150000,
    vidaUtil: 4,
    ocasiones: ['Aniversario'],
    imagen: 'ramo-novia-calas.jpg',
    descripcion: 'Ramo de calas blancas atado a mano, pensado para bodas y aniversarios.',
    fuente: 'https://images.rawpixel.com (Free bride white lily bouquet, CC0)',
  },
];

const [[columna]] = await pool.query(
  `SELECT COUNT(*) AS n FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'producto' AND column_name = 'imagen_url'`,
);
if (!columna.n) {
  console.error('Falta la columna producto.imagen_url: aplica primero docs/fase-4-base-de-datos/scripts/06-producto-imagen.sql.');
  await pool.end();
  process.exit(1);
}

const idPorNombre = async (tabla, columnaId) => {
  const [filas] = await pool.query(`SELECT ${columnaId} AS id, nombre FROM ${tabla}`);
  return Object.fromEntries(filas.map((f) => [f.nombre, f.id]));
};
const categorias = await idPorNombre('categoria', 'id_categoria');
const ocasiones = await idPorNombre('ocasion', 'id_ocasion');

for (const p of productos) {
  const idCategoria = categorias[p.categoria];
  if (!idCategoria) {
    console.warn(`- ${p.nombre}: se omite, no existe la categoría ${p.categoria}`);
    continue;
  }
  const imagenUrl = `/imagenes/productos/${p.imagen}`;
  const [[existente]] = await pool.query('SELECT id_producto FROM producto WHERE nombre = ? LIMIT 1', [p.nombre]);
  let id = existente?.id_producto;
  if (id) {
    await pool.query(
      `UPDATE producto SET id_categoria = ?, descripcion = ?, imagen_url = ?, precio = ?,
              vida_util_estimada_dias = ?, estado = 'ACTIVO' WHERE id_producto = ?`,
      [idCategoria, p.descripcion, imagenUrl, p.precio, p.vidaUtil, id],
    );
  } else {
    const [r] = await pool.query(
      `INSERT INTO producto (id_categoria, nombre, descripcion, imagen_url, precio, fecha_ingreso, vida_util_estimada_dias, estado)
       VALUES (?, ?, ?, ?, ?, CURRENT_DATE, ?, 'ACTIVO')`,
      [idCategoria, p.nombre, p.descripcion, imagenUrl, p.precio, p.vidaUtil],
    );
    id = r.insertId;
  }
  await pool.query(
    'INSERT IGNORE INTO inventario (id_producto, stock_actual, umbral_stock_minimo) VALUES (?, ?, ?)',
    [id, STOCK_INICIAL, UMBRAL_MINIMO],
  );
  for (const ocasion of p.ocasiones) {
    if (ocasiones[ocasion]) {
      await pool.query('INSERT IGNORE INTO producto_ocasion (id_producto, id_ocasion) VALUES (?, ?)', [id, ocasiones[ocasion]]);
    }
  }
  console.log(`- ${existente ? 'actualizado' : 'creado'}: ${p.nombre} (${p.categoria}, $${p.precio.toLocaleString('es-CO')})`);
}

await pool.end();
