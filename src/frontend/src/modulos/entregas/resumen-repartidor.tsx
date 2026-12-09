import { Link } from 'react-router-dom';
import { Cargando, ErrorCarga, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { useSesion } from '../../estado/sesion';
import { formatoFecha, hoyIso } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from '../pedidos/estado-pedido';
import { textoFranja } from '../pedidos/servicio';
import { servicioEntregas, textoDireccion } from './servicio';

function Indicador({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <section className="tarjeta">
      <p className="indicador-titulo">{titulo}</p>
      <p className="indicador-valor">{valor}</p>
    </section>
  );
}

/** D01 Resumen del repartidor. HU-035. */
export default function ResumenRepartidor() {
  const { usuario } = useSesion();
  const { datos, cargando, error, recargar } = useCarga(
    () => Promise.all([servicioEntregas.listar('activas'), servicioEntregas.listar('historial')]),
    [],
  );
  const hoy = hoyIso();
  const [activas, historial] = datos ?? [[], []];

  return (
    <PaginaPanel
      migas="Resumen"
      titulo={`Hola, ${usuario?.nombre ?? 'repartidor'}`}
      descripcion="Tus entregas asignadas y lo que ya entregaste hoy."
      referencia="RF-035 · RN-26"
    >
      {cargando ? (
        <Cargando />
      ) : error ? (
        <ErrorCarga mensaje={error} alReintentar={recargar} />
      ) : (
        <>
          <div className="rejilla-indicadores">
            <Indicador titulo="Por entregar hoy" valor={activas.filter((e) => e.fechaEntrega === hoy).length} />
            <Indicador titulo="En camino" valor={activas.filter((e) => e.estado === 'EN_CAMINO').length} />
            <Indicador titulo="Pendientes en total" valor={activas.length} />
            <Indicador titulo="Entregadas hoy" valor={historial.filter((e) => e.fechaHoraEntregaReal?.startsWith(hoy)).length} />
          </div>

          <section className="tarjeta">
            <h2>Próximas entregas</h2>
            {!activas.length ? (
              <Vacio titulo="No tienes entregas asignadas">Cuando el administrador te asigne un pedido aparecerá aquí.</Vacio>
            ) : (
              <ul className="lista-filas">
                {activas.slice(0, 3).map((e) => (
                  <li key={e.id}>
                    <span>
                      <strong>{e.codigo}</strong> · {e.destinatario}
                      <small className="texto-suave">
                        {formatoFecha(e.fechaEntrega)}, {textoFranja(e)} · {textoDireccion(e)}
                      </small>
                    </span>
                    <span className="fila-acciones">
                      <EstadoPedidoEtiqueta estado={e.estado} />
                      <Link to={`/repartidor/entregas/${e.id}`}>Ver →</Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {activas.length > 3 && (
              <p className="enlace-volver"><Link to="/repartidor/entregas">Ver todas mis entregas →</Link></p>
            )}
          </section>
        </>
      )}
    </PaginaPanel>
  );
}
