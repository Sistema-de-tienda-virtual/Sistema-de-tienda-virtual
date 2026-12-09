import { Link } from 'react-router-dom';
import { Cargando, ErrorCarga, Vacio } from '../../componentes';
import { formatoFecha, formatoPesos } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from './estado-pedido';
import { servicioPedidos } from './servicio';

/** R07 / C08 Mis pedidos. HU-029: solo los de mi cuenta, del más reciente al más antiguo. */
export default function MisPedidos() {
  const { datos, cargando, error, recargar } = useCarga(() => servicioPedidos.listarMios(), []);

  return (
    <>
      <h1>Mis pedidos</h1>
      <p className="texto-suave">Sigue el estado de tus compras.</p>
      <section className="tarjeta">
        {cargando ? (
          <Cargando />
        ) : error ? (
          <ErrorCarga mensaje={error} alReintentar={recargar} />
        ) : !datos?.length ? (
          <Vacio titulo="Aún no tienes pedidos">
            <Link to="/catalogo">Explora el catálogo</Link> y haz tu primera compra.
          </Vacio>
        ) : (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Fecha de compra</th>
                  <th>Para</th>
                  <th>Entrega</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {datos.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.codigo}</strong></td>
                    <td>{formatoFecha(p.fechaCreacion)}</td>
                    <td>{p.destinatario}</td>
                    <td>{formatoFecha(p.fechaEntrega)}</td>
                    <td>{formatoPesos(p.total)}</td>
                    <td><EstadoPedidoEtiqueta estado={p.estado} /></td>
                    <td><Link to={String(p.id)}>Ver detalle →</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
