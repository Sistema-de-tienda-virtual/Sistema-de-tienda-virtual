import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Cargando, ErrorCarga } from '../../componentes';
import { formatoFecha, formatoPesos } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from './estado-pedido';
import { ProgresoPedido } from './progreso-pedido';
import { servicioPedidos, textoFranja } from './servicio';

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <dt>{titulo}</dt>
      <dd>{children}</dd>
    </>
  );
}

/**
 * R07 / C09 Detalle de mi pedido. HU-030: productos, destinatario, entrega, dedicatoria,
 * total y avance del estado. Un pedido de otra cuenta muestra el error de acceso (CA-3).
 */
export default function MiPedido() {
  const id = Number(useParams().id);
  const { datos: pedido, cargando, error, recargar } = useCarga(() => servicioPedidos.obtenerMio(id), [id]);

  return (
    <>
      {cargando ? (
        <Cargando />
      ) : error || !pedido ? (
        <>
          <ErrorCarga mensaje={error ?? 'No fue posible cargar el pedido.'} alReintentar={recargar} />
          <p><Link to="/mis-pedidos">← Volver a mis pedidos</Link></p>
        </>
      ) : (
        <>
          <div className="fila-titulo">
            <h1>Pedido {pedido.codigo}</h1>
            <EstadoPedidoEtiqueta estado={pedido.estado} />
          </div>
          <p className="texto-suave">Comprado el {formatoFecha(pedido.fechaCreacion)}</p>

          <section className="tarjeta">
            <h2>Estado del pedido</h2>
            <ProgresoPedido estado={pedido.estado} />
            {pedido.fechaHoraEntregaReal && (
              <p className="texto-suave texto-pequeno">
                Entregado el {formatoFecha(pedido.fechaHoraEntregaReal)} a las {pedido.fechaHoraEntregaReal.slice(11, 16)}.
              </p>
            )}
          </section>

          <div className="rejilla-tarjetas">
            <section className="tarjeta">
              <h2>Entrega</h2>
              <dl className="lista-datos">
                <Dato titulo="Para">{pedido.destinatario}</Dato>
                {pedido.entrega && (
                  <Dato titulo="Dirección">{pedido.entrega.direccion}, {pedido.entrega.barrio}, {pedido.entrega.ciudad}</Dato>
                )}
                <Dato titulo="Fecha">{formatoFecha(pedido.fechaEntrega)}</Dato>
                <Dato titulo="Franja">{textoFranja(pedido)}</Dato>
                {pedido.dedicatoria && <Dato titulo="Dedicatoria">“{pedido.dedicatoria}”</Dato>}
              </dl>
            </section>

            <section className="tarjeta">
              <h2>Productos</h2>
              {pedido.items.length ? (
                <ul className="lista-simple">
                  {pedido.items.map((item) => (
                    <li key={item.idProducto}>
                      {item.cantidad} × {item.nombre} · {formatoPesos(item.subtotal)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="texto-suave">Sin productos registrados.</p>
              )}
              <p className="texto-total">Total: {formatoPesos(pedido.total)}</p>
            </section>
          </div>

          <p className="enlace-volver"><Link to="/mis-pedidos">← Volver a mis pedidos</Link></p>
        </>
      )}
    </>
  );
}
