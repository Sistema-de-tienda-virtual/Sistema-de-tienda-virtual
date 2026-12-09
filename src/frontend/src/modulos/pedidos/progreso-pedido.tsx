import { Alerta } from '../../componentes';
import { NOMBRE_ESTADO_PEDIDO, type EstadoPedido } from './servicio';

const PASOS: EstadoPedido[] = ['CONFIRMADO', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO'];

/** HU-030 CA-2: en qué punto del ciclo está el pedido (RN-29). Estilos en estilos/componentes.css. */
export function ProgresoPedido({ estado }: { estado: EstadoPedido }) {
  if (estado === 'CANCELADO') {
    return <Alerta tipo="error" titulo="Pedido cancelado">Este pedido fue cancelado y no se entregará.</Alerta>;
  }
  if (estado === 'NO_ENTREGADO') {
    return (
      <Alerta tipo="aviso" titulo="No se pudo entregar">
        El repartidor no pudo entregar el pedido. La floristería lo reprogramará o se comunicará contigo.
      </Alerta>
    );
  }
  const actual = PASOS.indexOf(estado);
  return (
    <ol className="progreso-pedido" aria-label="Avance del pedido">
      {PASOS.map((paso, i) => (
        <li key={paso} className={i <= actual ? 'hecho' : undefined} aria-current={i === actual ? 'step' : undefined}>
          {NOMBRE_ESTADO_PEDIDO[paso]}
        </li>
      ))}
    </ol>
  );
}
