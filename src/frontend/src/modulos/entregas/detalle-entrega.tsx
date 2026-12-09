import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alerta, CampoTexto, Cargando, Confirmacion, ErrorCarga } from '../../componentes';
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

type Destino = 'EN_CAMINO' | 'ENTREGADO' | 'NO_ENTREGADO';

const TEXTOS: Record<Destino, { titulo: string; aviso: string }> = {
  EN_CAMINO: { titulo: '¿Sales a entregar este pedido?', aviso: 'Marcaste el pedido «En camino». El cliente ya lo puede ver.' },
  ENTREGADO: { titulo: '¿Confirmas que entregaste el pedido?', aviso: 'Entrega registrada. ¡Buen trabajo!' },
  NO_ENTREGADO: { titulo: '¿No pudiste entregar el pedido?', aviso: 'Quedó registrado que no se pudo entregar. El administrador decidirá si se reprograma.' },
};

/** D03 Detalle de la entrega. HU-035 y HU-036: marcar En camino, Entregado o No entregado con motivo (CA-4). */
export default function DetalleEntrega() {
  const id = Number(useParams().id);
  const { datos: entrega, cargando, error, recargar, setDatos } = useCarga(() => servicioEntregas.obtener(id), [id]);
  const [destino, setDestino] = useState<Destino | null>(null);
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string>();
  const [falla, setFalla] = useState<string>();

  const siguiente: Destino | null = entrega?.estado === 'EN_PREPARACION' ? 'EN_CAMINO' : entrega?.estado === 'EN_CAMINO' ? 'ENTREGADO' : null;

  function abrir(estado: Destino) {
    setDestino(estado);
    setMotivo('');
    setErrorMotivo(undefined);
  }

  async function cambiar() {
    if (!destino) return;
    const conMotivo = destino === 'NO_ENTREGADO';
    if (conMotivo && !motivo.trim()) return setErrorMotivo('Escribe el motivo.');
    setOcupado(true);
    setFalla(undefined);
    setAviso(undefined);
    try {
      const actualizada = await servicioEntregas.cambiarEstado(id, destino, conMotivo ? motivo : undefined);
      setDatos(actualizada);
      setAviso(TEXTOS[destino].aviso);
      setDestino(null);
    } catch (err) {
      if (err instanceof ErrorApi && err.porCampo().motivo) {
        setErrorMotivo(err.porCampo().motivo);
      } else {
        setFalla(err instanceof ErrorApi ? err.message : 'No fue posible actualizar la entrega.');
        setDestino(null);
      }
    } finally {
      setOcupado(false);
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
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button type="button" className="boton boton-primario" disabled={ocupado} onClick={() => abrir(siguiente)}>
                    Marcar «{NOMBRE_ESTADO_PEDIDO[siguiente]}»
                  </button>
                  {entrega.estado === 'EN_CAMINO' && (
                    <button type="button" className="boton boton-contorno" disabled={ocupado} onClick={() => abrir('NO_ENTREGADO')}>
                      No se pudo entregar
                    </button>
                  )}
                </div>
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
            abierto={destino !== null}
            titulo={destino ? TEXTOS[destino].titulo : ''}
            textoConfirmar={destino ? `Marcar «${NOMBRE_ESTADO_PEDIDO[destino]}»` : 'Confirmar'}
            peligro={destino === 'NO_ENTREGADO'}
            ocupado={ocupado}
            alConfirmar={cambiar}
            alCancelar={() => setDestino(null)}
          >
            <p className="texto-suave">
              {destino === 'ENTREGADO'
                ? `Se registrará la hora de entrega a ${entrega.destinatario} y el pedido quedará cerrado.`
                : destino === 'NO_ENTREGADO'
                  ? 'Cuenta por qué no se pudo entregar: el administrador lo verá para reprogramar o cancelar.'
                  : 'El cliente y el administrador verán que el pedido va en camino.'}
            </p>
            {destino === 'NO_ENTREGADO' && (
              <CampoTexto
                etiqueta="Motivo"
                value={motivo}
                maxLength={255}
                rows={3}
                onChange={(e) => setMotivo(e.target.value)}
                error={errorMotivo}
                autoFocus
              />
            )}
          </Confirmacion>
        </>
      )}
    </PaginaPanel>
  );
}
