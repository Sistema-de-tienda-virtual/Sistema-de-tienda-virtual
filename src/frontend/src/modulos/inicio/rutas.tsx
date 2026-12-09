import type { RutasModulo } from '../tipos';
import { InicioTienda } from './vista-inicio-cliente';

const rutas: RutasModulo = {
  tienda: [{ index: true, element: <InicioTienda /> }],
};

export default rutas;
