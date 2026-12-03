import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';

/**
 * Módulo carrito: Carrito de compras.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  tienda: [
    {
      path: 'carrito',
      element: <EnConstruccion modulo="Carrito" pantallas="V06; R04 o C04 y C05" historias="HU-019, HU-020, HU-021, HU-022" />,
    },
  ],
};

export default rutas;
