import type { RutasModulo } from '../tipos';
import ResumenRepartidor from './resumen-repartidor';
import MisEntregas from './mis-entregas';
import DetalleEntrega from './detalle-entrega';
import HistorialEntregas from './historial-entregas';

/** Módulo entregas: vistas del repartidor (HU-035, HU-036). Ver README.md de esta carpeta. */
const rutas: RutasModulo = {
  repartidor: [
    { index: true, element: <ResumenRepartidor /> },
    { path: 'entregas', element: <MisEntregas /> },
    { path: 'entregas/:id', element: <DetalleEntrega /> },
    { path: 'historial', element: <HistorialEntregas /> },
  ],
};

export default rutas;
