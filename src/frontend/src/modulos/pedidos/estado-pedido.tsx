import { NOMBRE_ESTADO_PEDIDO, type EstadoPedido } from './servicio';

const CLASE: Record<EstadoPedido, string> = {
  CONFIRMADO: 'estado-neutro',
  EN_PREPARACION: 'estado-neutro',
  EN_CAMINO: 'estado-aviso',
  ENTREGADO: 'estado-activo',
  CANCELADO: 'estado-inactivo',
  NO_ENTREGADO: 'estado-aviso',
};

/** Etiqueta del estado del pedido con su nombre en español (RN-22). */
export function EstadoPedidoEtiqueta({ estado }: { estado: EstadoPedido }) {
  return <span className={`estado ${CLASE[estado]}`}>{NOMBRE_ESTADO_PEDIDO[estado]}</span>;
}
