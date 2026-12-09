import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import ListadoPedidos from './listado-pedidos';
import DetallePedido from './detalle-pedido';
import MisPedidos from './mis-pedidos';
import MiPedido from './mi-pedido';

/**
 * Módulo pedidos: Checkout, historial del cliente y gestión de pedidos del administrador.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  cliente: [
    {
      path: 'checkout/*',
      element: <EnConstruccion modulo="Finalizar pedido" pantallas="R05 a R06 o C06 a C07" historias="HU-023, HU-024, HU-025, HU-026" />,
    },
    { path: 'mis-pedidos', element: <MisPedidos /> },
    { path: 'mis-pedidos/:id', element: <MiPedido /> },
  ],
  admin: [
    { path: 'pedidos', element: <ListadoPedidos /> },
    { path: 'pedidos/:id', element: <DetallePedido /> },
    {
      path: 'configuracion/*',
      element: (
        <PaginaPanel migas="Configuración de entregas" titulo="Configuración de entregas">
          <EnConstruccion modulo="Configuración de entregas" pantallas="AD70" />
        </PaginaPanel>
      ),
    },
  ],
  empleado: [
    {
      path: 'pedidos/*',
      element: (
        <PaginaPanel migas="Pedidos en preparación" titulo="Pedidos en preparación">
          <EnConstruccion modulo="Pedidos en preparación" pantallas="E02" historias="HU-033" />
        </PaginaPanel>
      ),
    },
  ],
};

export default rutas;
