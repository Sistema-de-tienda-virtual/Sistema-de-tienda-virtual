import type { RutasModulo } from '../tipos';
import { FormularioPromocion, ListadoPromociones } from './pantallas';
import './promociones.css';

const rutas: RutasModulo = {
  admin: [
    { path: 'promociones', element: <ListadoPromociones /> },
    { path: 'promociones/nueva', element: <FormularioPromocion key="nueva" /> },
    { path: 'promociones/:id/editar', element: <FormularioPromocion key="editar" /> },
  ],
};

export default rutas;
