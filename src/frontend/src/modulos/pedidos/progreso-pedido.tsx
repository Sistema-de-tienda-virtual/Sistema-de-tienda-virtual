import { Alerta } from '../../componentes';
import { NOMBRE_ESTADO_PEDIDO, type EstadoPedido } from './servicio';

const PASOS: EstadoPedido[] = ['CONFIRMADO', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO'];

/** HU-030 CA-2: en qué punto del ciclo está el pedido (RN-29). */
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
    <ol aria-label="Avance del pedido" style={{ display: 'grid', gridTemplateColumns: `repeat(${PASOS.length}, 1fr)`, gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0 }}>
      {PASOS.map((paso, i) => {
        const hecho = i <= actual;
        return (
          <li key={paso} aria-current={i === actual ? 'step' : undefined} style={{ textAlign: 'center' }}>
            <div
              style={{
                height: '6px',
                borderRadius: '999px',
                background: hecho ? 'var(--color-primario)' : 'var(--color-borde)',
                marginBottom: '0.5rem',
              }}
            />
            <span className="texto-pequeno" style={{ fontWeight: i === actual ? 600 : 400, color: hecho ? 'inherit' : 'var(--color-texto-suave)' }}>
              {NOMBRE_ESTADO_PEDIDO[paso]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
