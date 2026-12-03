import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';

/**
 * Módulo inventario: Existencias, entradas, movimientos y merma; vistas del empleado.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  admin: [
    {
      path: 'inventario/*',
      element: (
        <PaginaPanel migas="Inventario" titulo="Inventario">
          <EnConstruccion modulo="Inventario" pantallas="AD30 a AD37" historias="HU-037, HU-039, HU-040" />
        </PaginaPanel>
      ),
    },
  ],
  empleado: [
    {
      index: true,
      element: (
        <PaginaPanel migas="Resumen del empleado" titulo="Resumen del empleado">
          <EnConstruccion modulo="Resumen del empleado" pantallas="E01" />
        </PaginaPanel>
      ),
    },
    {
      path: 'movimientos/*',
      element: (
        <PaginaPanel migas="Movimientos" titulo="Movimientos">
          <EnConstruccion modulo="Movimientos" pantallas="E03 a E05" historias="HU-037" />
        </PaginaPanel>
      ),
    },
    {
      path: 'merma/*',
      element: (
        <PaginaPanel migas="Registrar merma" titulo="Registrar merma">
          <EnConstruccion modulo="Registrar merma" pantallas="E06, E07" historias="HU-040" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
