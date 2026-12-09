import type { RutasModulo } from '../tipos';
import { InicioVisitante } from './vista-inicio-visitante';

const rutas: RutasModulo = {
  tienda: [{ index: true, element: <InicioVisitante /> }],
};

export default rutas;
