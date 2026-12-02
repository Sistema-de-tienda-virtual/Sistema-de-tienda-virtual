import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';

/**
 * Módulo catalogo-admin: Administración de productos, categorías y ocasiones.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  admin: [
    {
      path: 'productos/*',
      element: (
        <PaginaPanel migas="Productos" titulo="Productos">
          <EnConstruccion modulo="Productos" pantallas="AD20 a AD25" historias="HU-009, HU-010, HU-011" />
        </PaginaPanel>
      ),
    },
    {
      path: 'categorias/*',
      element: (
        <PaginaPanel migas="Categorías y ocasiones" titulo="Categorías y ocasiones">
          <EnConstruccion modulo="Categorías y ocasiones" pantallas="AD26 a AD28" historias="HU-012" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
