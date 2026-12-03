import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';

/**
 * Módulo entregas: Vistas del repartidor.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  repartidor: [
    {
      index: true,
      element: (
        <PaginaPanel migas="Resumen del repartidor" titulo="Resumen del repartidor">
          <EnConstruccion modulo="Resumen del repartidor" pantallas="D01" historias="HU-035" />
        </PaginaPanel>
      ),
    },
    {
      path: 'entregas/*',
      element: (
        <PaginaPanel migas="Mis entregas" titulo="Mis entregas">
          <EnConstruccion modulo="Mis entregas" pantallas="D02, D03" historias="HU-035, HU-036" />
        </PaginaPanel>
      ),
    },
    {
      path: 'historial/*',
      element: (
        <PaginaPanel migas="Historial de entregas" titulo="Historial de entregas">
          <EnConstruccion modulo="Historial de entregas" pantallas="D04" historias="HU-035" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
