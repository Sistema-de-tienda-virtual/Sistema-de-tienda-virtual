import { Link } from 'react-router-dom';
import { Cargando, ErrorCarga, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoFecha } from '../../utilidades/formato';
import { EstadoPedidoEtiqueta } from '../pedidos/estado-pedido';
import { useCarga } from '../../utilidades/use-carga';
import { servicioEntregas, textoDireccion } from './servicio';

/** D04 Historial de entregas. HU-035: lo que ya entregué, de lo más reciente a lo más antiguo. */
export default function HistorialEntregas() {
  const { datos, cargando, error, recargar } = useCarga(() => servicioEntregas.listar('historial'), []);

  return (
    <PaginaPanel migas="Historial" titulo="Historial de entregas" descripcion="Pedidos que entregaste o que no se pudieron entregar." referencia="RF-035 · RN-27">
      <section className="tarjeta">
        {cargando ? (
          <Cargando />
        ) : error ? (
          <ErrorCarga mensaje={error} alReintentar={recargar} />
        ) : !datos?.length ? (
          <Vacio titulo="Aún no has entregado pedidos">Cuando marques una entrega como «Entregado» aparecerá aquí.</Vacio>
        ) : (
          <>
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Destinatario</th>
                    <th>Dirección</th>
                    <th>Resultado</th>
                    <th>Entregado el</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.map((e) => (
                    <tr key={e.id}>
                      <td><strong>{e.codigo}</strong></td>
                      <td>{e.destinatario}</td>
                      <td>{textoDireccion(e)}</td>
                      <td><EstadoPedidoEtiqueta estado={e.estado} /></td>
                      <td>
                        {e.fechaHoraEntregaReal ? `${formatoFecha(e.fechaHoraEntregaReal)} ${e.fechaHoraEntregaReal.slice(11, 16)}` : '—'}
                      </td>
                      <td><Link to={`/repartidor/entregas/${e.id}`}>Ver →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tabla-pie">Mostrando {datos.length} entrega{datos.length === 1 ? '' : 's'}</div>
          </>
        )}
      </section>
    </PaginaPanel>
  );
}
