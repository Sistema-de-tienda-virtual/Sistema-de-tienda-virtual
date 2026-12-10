import type { RutasModulo } from '../tipos';
import ListadoPedidos from './listado-pedidos';
import DetallePedido from './detalle-pedido';
import MisPedidos from './mis-pedidos';
import MiPedido from './mi-pedido';
import ConfiguracionEntregas from './configuracion-entregas';
import Checkout from './checkout';
import PedidoConfirmado from './pedido-confirmado';
import PedidosPorPreparar from './pedidos-por-preparar';

/**
 * Módulo pedidos: Checkout, historial del cliente y gestión de pedidos del administrador.
 * Ver README.md de esta carpeta.
 */
const rutas: RutasModulo = {
  cliente: [
    { path: 'checkout', element: <Checkout /> },
    { path: 'checkout/confirmado/:id', element: <PedidoConfirmado /> },
    { path: 'mis-pedidos', element: <MisPedidos /> },
    { path: 'mis-pedidos/:id', element: <MiPedido /> },
  ],
  admin: [
    { path: 'pedidos', element: <ListadoPedidos /> },
    { path: 'pedidos/:id', element: <DetallePedido /> },
    { path: 'configuracion', element: <ConfiguracionEntregas /> },
  ],
  empleado: [
    { path: 'pedidos', element: <PedidosPorPreparar /> },
  ],
};

export default rutas;
