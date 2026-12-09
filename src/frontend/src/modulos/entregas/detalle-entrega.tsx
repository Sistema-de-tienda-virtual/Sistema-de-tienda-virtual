import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alerta, Cargando, Confirmacion, ErrorCarga } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoFecha } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from '../pedidos/estado-pedido';
import { NOMBRE_ESTADO_PEDIDO, textoFranja } from '../pedidos/servicio';
import { servicioEntregas } from './servicio';

const estiloDatos = { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.5rem 1.5rem', margin: 0 } as const;

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <dt className="texto-suave">{titulo}</dt>
      <dd style={{ margin: 0 }}>{children}</dd>
    </>
  );
}

/** D03 Detalle de la entrega. HU-035 y HU-036: marcar En camino o Entregado. */
export default function DetalleEntrega() {
  const id = Number(useParams().id);
  const { datos: entrega, cargando, error, recargar, setDatos } = useCarga(() => servicioEntregas.obtener(id), [id]);
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string>();
  const [falla, setFalla] = useState<string>();

  const siguiente = entrega?.estado === 'EN_PREPARACION' ? 'EN_CAMINO' : entrega?.estado === 'EN_CAMINO' ? 'ENTREGADO' : null;

  async function cambiar() {
    if (!siguiente) return;
    setOcupado(true);
    setFalla(undefined);
    setAviso(undefined);
    try {
      const actualizada = await servicioEntregas.cambiarEstado(id, siguiente);
      setDatos(actualizada);
      setAviso(siguiente === 'ENTREGADO' ? 'Entrega registrada. ¡Buen trabajo!' : 'Marcaste el pedido «En camino». El cliente ya lo puede ver.');
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible actualizar la entrega.');
    } finally {
      setOcupado(false);
      setConfirmar(false);
    }
  }

  return (
    <PaginaPanel
      migas="Mis entregas / Detalle"
      titulo={entrega ? `Entrega ${entrega.codigo}` : 'Detalle de la entrega'}
      referencia="RF-035 · RF-036 · RN-26 · RN-27"
    >
      {cargando ? (
        <Cargando />
      ) : error || !entrega ? (
        <ErrorCarga mensaje={error ?? 'No fue posible cargar la entrega.'} alReintentar={recargar} />
      ) : (
        <>
          {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
          {falla && <Alerta tipo="error">{falla}</Alerta>}
          <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'start' }}>
            <section className="tarjeta">
              <h2>A quién y dónde</h2>
              <dl style={estiloDatos}>
                <Dato titulo="Destinatario">{entrega.destinatario}</Dato>
                {entrega.entrega ? (
                  <>
                    <Dato titulo="Dirección">{entrega.entrega.direccion}</Dato>
                    <Dato titulo="Barrio">{entrega.entrega.barrio}, {entrega.entrega.ciudad}</Dato>
                    <Dato titulo="Zona">{entrega.entrega.zona}</Dato>
                    {entrega.entrega.referencia && <Dato titulo="Referencia">{entrega.entrega.referencia}</Dato>}
                  </>
                ) : (
                  <Dato titulo="Dirección"><span className="texto-suave">Sin dirección registrada</span></Dato>
                )}
                {entrega.dedicatoria && <Dato titulo="Dedicatoria">“{entrega.dedicatoria}”</Dato>}
              </dl>
            </section>

            <section className="tarjeta">
              <h2>Cuándo</h2>
              <dl style={estiloDatos}>
                <Dato titulo="Estado"><EstadoPedidoEtiqueta estado={entrega.estado} /></Dato>
                <Dato titulo="Fecha">{formatoFecha(entrega.fechaEntrega)}</Dato>
                <Dato titulo="Franja">{textoFranja(entrega)}</Dato>
                {entrega.fechaHoraEntregaReal && (
                  <Dato titulo="Entregado el">
                    {formatoFecha(entrega.fechaHoraEntregaReal)} {entrega.fechaHoraEntregaReal.slice(11, 16)}
                  </Dato>
                )}
              </dl>
              <hr className="acceso-separador" />
              {siguiente ? (
                <button type="button" className="boton boton-primario" disabled={ocupado} onClick={() => setConfirmar(true)}>
                  Marcar «{NOMBRE_ESTADO_PEDIDO[siguiente]}»
                </button>
              ) : (
                <p className="texto-suave texto-pequeno">Esta entrega ya está cerrada.</p>
              )}
            </section>

            <section className="tarjeta">
              <h2>Qué llevar</h2>
              <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                {entrega.items.map((item, i) => (
                  <li key={i}>{item.cantidad} × {item.nombre}</li>
                ))}
              </ul>
            </section>
          </div>

          <p style={{ marginTop: '1.5rem' }}>
            <Link to="/repartidor/entregas">← Volver a mis entregas</Link>
          </p>

          <Confirmacion
            abierto={confirmar}
            titulo={siguiente === 'ENTREGADO' ? '¿Confirmas que entregaste el pedido?' : '¿Sales a entregar este pedido?'}
            textoConfirmar={siguiente ? `Marcar «${NOMBRE_ESTADO_PEDIDO[siguiente]}»` : 'Confirmar'}
            ocupado={ocupado}
            alConfirmar={cambiar}
            alCancelar={() => setConfirmar(false)}
          >
            <p className="texto-suave">
              {siguiente === 'ENTREGADO'
                ? `Se registrará la hora de entrega a ${entrega.destinatario} y el pedido quedará cerrado.`
                : 'El cliente y el administrador verán que el pedido va en camino.'}
            </p>
          </Confirmacion>
        </>
      )}
    </PaginaPanel>
  );
}
