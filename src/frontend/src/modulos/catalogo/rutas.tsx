import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { CatalogPage } from './listado-productos';
import { ProductPage } from './detalle-producto';

/**
 * Módulo catalogo: Inicio, catálogo público, búsqueda, filtros y detalle de producto.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  tienda: [
    {
      index: true,
      element: (
        <EnConstruccion
          modulo="Inicio"
          pantallas="V01; R01 o C01"
          historias="HU-007"
        />
      ),
    },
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
