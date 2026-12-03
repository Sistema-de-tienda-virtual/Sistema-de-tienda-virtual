import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';

/**
 * Módulo catalogo: Inicio, catálogo público, búsqueda, filtros y detalle de producto.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  tienda: [
    {
      index: true,
      element: <EnConstruccion modulo="Inicio" pantallas="V01; R01 o C01" historias="HU-007" />,
    },
    {
      path: 'catalogo',
      element: <EnConstruccion modulo="Catálogo" pantallas="V02; R02 o C02" historias="HU-007, HU-015, HU-016, HU-017, HU-018" />,
    },
    {
      path: 'producto/:id',
      element: <EnConstruccion modulo="Detalle del producto" pantallas="V03; R03 o C03" historias="HU-008" />,
    },
  ],
};

export default rutas;
