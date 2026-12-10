import { errores } from '../../comun/errores.js';
import * as repositorio from './repositorio.js';

/** Imagen cuando el producto no tiene `imagen_url` (script 06). */
const IMAGEN_RESPALDO = '/imagenes/producto-sin-imagen.png';

export function disponibilidad(stock) {
  if (stock === null) return 'INVENTARIO_NO_DISPONIBLE';
  return stock === 0 ? 'AGOTADO' : 'DISPONIBLE';
}

function resumir(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    precio: fila.precio,
    categoria: { id: fila.categoriaId, nombre: fila.categoriaNombre },
    imagenUrl: fila.imagenUrl ?? IMAGEN_RESPALDO,
    disponibilidad: disponibilidad(fila.stockActual),
  };
}

const cantidadPorPagina = Number(
  process.env.CATALOGO_PRODUCTOS_POR_PAGINA ?? 12,
);
if (
  !Number.isInteger(cantidadPorPagina) ||
  cantidadPorPagina < 1 ||
  cantidadPorPagina > 100
) {
  throw new Error(
    'CATALOGO_PRODUCTOS_POR_PAGINA debe ser un entero entre 1 y 100.',
  );
}

export async function listar(criterios) {
  const { pagina } = criterios;
  const [filas, categorias, ocasiones] = await Promise.all([
    repositorio.listar(
      criterios,
      cantidadPorPagina,
      (pagina - 1) * cantidadPorPagina,
    ),
    repositorio.categoriasActivas(),
    repositorio.ocasionesActivas(),
  ]);
  const totalProductos = Number(filas[0].totalProductos);
  return {
    items: filas.filter((fila) => fila.id !== null).map(resumir),
    filtros: { categorias, ocasiones },
    paginacion: {
      pagina,
      cantidadPorPagina,
      totalProductos,
      totalPaginas: Math.ceil(totalProductos / cantidadPorPagina),
    },
  };
}

export async function detalle(id) {
  const fila = await repositorio.buscar(id);
  if (!fila) throw errores.noEncontrado('Producto no encontrado.');
  const ocasiones = await repositorio.ocasionesProducto(id);
  return { ...resumir(fila), descripcion: fila.descripcion, ocasiones };
}
