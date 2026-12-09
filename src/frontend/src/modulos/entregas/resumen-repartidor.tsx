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
      <p className="texto-suave texto-pequeno" style={{ margin: 0 }}>{titulo}</p>
      <p style={{ fontSize: '2rem', fontWeight: 600, margin: '0.25rem 0 0' }}>{valor}</p>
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
          <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: '1.5rem' }}>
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
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
                {activas.slice(0, 3).map((e) => (
                  <li key={e.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                    <span>
                      <strong>{e.codigo}</strong> · {e.destinatario}
                      <span className="texto-pequeno texto-suave" style={{ display: 'block' }}>
                        {formatoFecha(e.fechaEntrega)}, {textoFranja(e)} · {textoDireccion(e)}
                      </span>
                    </span>
                    <span style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <EstadoPedidoEtiqueta estado={e.estado} />
                      <Link to={`/repartidor/entregas/${e.id}`}>Ver →</Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {activas.length > 3 && (
              <p style={{ marginTop: '1rem' }}><Link to="/repartidor/entregas">Ver todas mis entregas →</Link></p>
            )}
          </section>
        </>
      )}
    </PaginaPanel>
  );
}
