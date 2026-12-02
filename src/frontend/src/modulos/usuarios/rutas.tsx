import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';

/**
 * Módulo usuarios: Cuentas del personal y asignación de roles.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  admin: [
    {
      path: 'usuarios/*',
      element: (
        <PaginaPanel migas="Usuarios y roles" titulo="Usuarios y roles">
          <EnConstruccion modulo="Usuarios y roles" pantallas="AD50 a AD54" historias="HU-006" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
