import type { RutasModulo } from '../tipos';
import { CatalogPage } from './listado-productos';
import { ProductPage } from './detalle-producto';

/**
 * Módulo catalogo: catálogo público, búsqueda, filtros y detalle de producto.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  tienda: [
    {
      path: 'catalogo',
      element: <CatalogPage />,
    },
    {
      path: 'producto/:id',
      element: <ProductPage />,
    },
  ],
};

export default rutas;
