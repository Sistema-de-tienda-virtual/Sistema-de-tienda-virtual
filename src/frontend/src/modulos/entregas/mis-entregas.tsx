import { Link } from 'react-router-dom';
import { Cargando, ErrorCarga, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoFecha } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from '../pedidos/estado-pedido';
import { textoFranja } from '../pedidos/servicio';
import { servicioEntregas, textoDireccion } from './servicio';

/** D02 Mis entregas. HU-035: solo los pedidos asignados a mí, en el orden de entrega. */
export default function MisEntregas() {
  const { datos, cargando, error, recargar } = useCarga(() => servicioEntregas.listar('activas'), []);

  return (
    <PaginaPanel
      migas="Mis entregas"
      titulo="Mis entregas"
      descripcion="Pedidos asignados a ti que faltan por entregar, del más próximo al más lejano."
      referencia="RF-035 · RN-26"
    >
      <section className="tarjeta">
        {cargando ? (
          <Cargando />
        ) : error ? (
          <ErrorCarga mensaje={error} alReintentar={recargar} />
        ) : !datos?.length ? (
          <Vacio titulo="No tienes entregas asignadas">Cuando el administrador te asigne un pedido aparecerá aquí.</Vacio>
        ) : (
          <>
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Destinatario</th>
                    <th>Dirección</th>
                    <th>Entrega</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.map((e) => (
                    <tr key={e.id}>
                      <td><strong>{e.codigo}</strong></td>
                      <td>{e.destinatario}</td>
                      <td>
                        {textoDireccion(e)}
                        {e.entrega && <div className="texto-pequeno texto-suave">{e.entrega.zona}</div>}
                      </td>
                      <td>
                        {formatoFecha(e.fechaEntrega)}
                        <div className="texto-pequeno texto-suave">{textoFranja(e)}</div>
                      </td>
                      <td><EstadoPedidoEtiqueta estado={e.estado} /></td>
                      <td><Link to={String(e.id)}>Ver entrega →</Link></td>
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
