import { Link, useParams } from 'react-router-dom';
import { Cargando, ErrorCarga } from '../../componentes';
import { formatoFecha, formatoPesos } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from './estado-pedido';
import { servicioPedidos, textoFranja } from './servicio';
import './checkout.css';

/** R06 / C07 Confirmación del pedido (HU-026): número, fecha, franja, total y estado. */
export default function PedidoConfirmado() {
  const id = Number(useParams().id);
  const { datos: pedido, cargando, error, recargar } = useCarga(() => servicioPedidos.obtenerMio(id), [id]);

  if (cargando) return <Cargando />;
  if (error || !pedido) return <ErrorCarga mensaje={error ?? 'No fue posible cargar el pedido.'} alReintentar={recargar} />;

  return (
    <div className="checkout">
      <section className="tarjeta confirmacion-pedido" aria-labelledby="titulo-confirmacion">
        <img
          className="confirmacion-pedido__foto"
          src="/imagenes/productos/ramo-rosas-vintage.jpg"
          alt=""
          width={960}
          height={260}
        />
        <p className="confirmacion-pedido__sello">Pedido confirmado</p>
        <h1 id="titulo-confirmacion">¡Tu pedido está en buenas manos!</h1>
        <p className="texto-suave">
          Recibimos tu pedido{pedido.destinatario ? ` para ${pedido.destinatario}` : ''} y pronto empezaremos a prepararlo.
          Puedes seguir su estado en Mis pedidos.
        </p>

        <div className="confirmacion-pedido__codigo">
          <span>Número de pedido</span>
          <strong>{pedido.codigo}</strong>
        </div>

        <dl className="confirmacion-pedido__datos">
          <div>
            <dt>Fecha de entrega</dt>
            <dd>{formatoFecha(pedido.fechaEntrega)}</dd>
          </div>
          <div>
            <dt>Franja horaria</dt>
            <dd>{textoFranja(pedido)}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{formatoPesos(pedido.total)}</dd>
          </div>
          <div>
            <dt>Estado</dt>
            <dd><EstadoPedidoEtiqueta estado={pedido.estado} /></dd>
          </div>
        </dl>

        <div className="fila-acciones confirmacion-pedido__acciones">
          <Link className="boton boton-primario" to={`/mis-pedidos/${pedido.id}`}>Ver mi pedido</Link>
          <Link className="boton boton-secundario" to="/catalogo">Seguir comprando</Link>
        </div>
      </section>
    </div>
  );
}
