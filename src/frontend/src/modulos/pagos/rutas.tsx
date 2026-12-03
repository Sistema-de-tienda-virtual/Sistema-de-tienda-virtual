import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';

/**
 * Módulo pagos: Pago simulado y consulta de transacciones.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  admin: [
    {
      path: 'pagos/*',
      element: (
        <PaginaPanel migas="Transacciones" titulo="Transacciones">
          <EnConstruccion modulo="Transacciones" pantallas="P01 a P05; AD71, AD72" historias="HU-027, HU-028" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
