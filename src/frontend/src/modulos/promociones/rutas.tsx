import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';

/**
 * Módulo promociones: Promociones por temporada.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  admin: [
    {
      path: 'promociones/*',
      element: (
        <PaginaPanel migas="Promociones" titulo="Promociones">
          <EnConstruccion modulo="Promociones" pantallas="AD40 a AD42" historias="HU-014" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
