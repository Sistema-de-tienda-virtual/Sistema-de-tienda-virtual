import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';

/**
 * Módulo reportes: Resumen del administrador y reportes.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  admin: [
    {
      index: true,
      element: (
        <PaginaPanel migas="Resumen" titulo="Resumen">
          <EnConstruccion modulo="Resumen" pantallas="AD10" />
        </PaginaPanel>
      ),
    },
    {
      path: 'reportes/*',
      element: (
        <PaginaPanel migas="Consultas y reportes" titulo="Consultas y reportes">
          <EnConstruccion modulo="Consultas y reportes" pantallas="AD60 a AD63" historias="HU-041, HU-042, HU-043" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
