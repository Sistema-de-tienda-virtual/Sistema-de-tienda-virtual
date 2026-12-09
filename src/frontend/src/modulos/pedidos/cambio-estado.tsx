import { useState } from 'react';
import { Alerta, CampoTexto, Confirmacion } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import {
  ESTADOS_CANCELABLES,
  ESTADOS_CON_MOTIVO,
  NOMBRE_ESTADO_PEDIDO,
  SIGUIENTES_ESTADOS,
  servicioPedidos,
  type DetallePedido,
  type EstadoPedido,
} from './servicio';

const TEXTO_CONFIRMAR: Partial<Record<EstadoPedido, string>> = {
  CANCELADO: 'El pedido pasará a «Cancelado» y no se podrá reactivar. Se devuelve al inventario lo que se descontó.',
  NO_ENTREGADO: 'Queda registrado que no se pudo entregar. Después podrás reprogramarlo o cancelarlo.',
};

/**
 * AD13 Cambiar estado, AD16 transición inválida, AD17 cancelar con confirmación y
 * AD18 resultado actualizado. HU-033 y HU-036 CA-4. El backend valida el ciclo (RN-29);
 * aquí solo se ofrecen los pasos permitidos. Cancelar y No entregado piden el motivo.
 */
export function CambioEstado({ pedido, alCambiar }: { pedido: DetallePedido; alCambiar: (p: DetallePedido) => void }) {
  const [destino, setDestino] = useState<EstadoPedido | null>(null);
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string>();
  const [falla, setFalla] = useState<string>();

  const siguientes = SIGUIENTES_ESTADOS[pedido.estado] ?? [];
  const cancelable = ESTADOS_CANCELABLES.includes(pedido.estado);
  const pideMotivo = destino !== null && ESTADOS_CON_MOTIVO.includes(destino);
  const reprogramar = pedido.estado === 'NO_ENTREGADO';

  function abrir(estado: EstadoPedido) {
    setDestino(estado);
    setMotivo('');
    setErrorMotivo(undefined);
  }

  async function confirmar() {
    if (!destino) return;
    if (pideMotivo && !motivo.trim()) return setErrorMotivo('Escribe el motivo.');
    setOcupado(true);
    setFalla(undefined);
    setAviso(undefined);
    try {
      const actualizado = await servicioPedidos.cambiarEstadoAdmin(pedido.id, destino, pideMotivo ? motivo : undefined);
      alCambiar(actualizado);
      setAviso(`El pedido ${actualizado.codigo} quedó en estado «${NOMBRE_ESTADO_PEDIDO[actualizado.estado]}».`);
      setDestino(null);
    } catch (err) {
      if (err instanceof ErrorApi && err.porCampo().motivo) {
        setErrorMotivo(err.porCampo().motivo);
      } else {
        setFalla(err instanceof ErrorApi ? err.message : 'No fue posible cambiar el estado.');
        setDestino(null);
      }
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="tarjeta">
      <h2>Cambiar estado</h2>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {falla && <Alerta tipo="error" titulo="No se pudo cambiar el estado">{falla}</Alerta>}
      {!siguientes.length ? (
        <p className="texto-suave">
          El pedido está «{NOMBRE_ESTADO_PEDIDO[pedido.estado]}» y ya no cambia de estado.
        </p>
      ) : (
        <>
          <p className="texto-suave texto-pequeno">
            {reprogramar
              ? 'El pedido no se pudo entregar: reprográmalo o cancélalo.'
              : 'El pedido avanza un paso a la vez: Confirmado → En preparación → En camino → Entregado.'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {siguientes.map((estado, i) => (
              <button
                key={estado}
                type="button"
                className={`boton ${i === 0 ? 'boton-primario' : 'boton-contorno'}`}
                disabled={ocupado}
                onClick={() => abrir(estado)}
              >
                {reprogramar ? 'Reprogramar (volver a «En preparación»)' : `Marcar «${NOMBRE_ESTADO_PEDIDO[estado]}»`}
              </button>
            ))}
            {cancelable && (
              <button type="button" className="boton boton-contorno" disabled={ocupado} onClick={() => abrir('CANCELADO')}>
                Cancelar pedido
              </button>
            )}
          </div>
        </>
      )}

      <Confirmacion
        abierto={destino !== null}
        titulo={destino === 'CANCELADO' ? `¿Cancelar el pedido ${pedido.codigo}?` : `¿Marcar el pedido como «${destino ? NOMBRE_ESTADO_PEDIDO[destino] : ''}»?`}
        textoConfirmar={destino === 'CANCELADO' ? 'Cancelar pedido' : 'Confirmar cambio'}
        peligro={pideMotivo}
        ocupado={ocupado}
        alConfirmar={confirmar}
        alCancelar={() => setDestino(null)}
      >
        <p className="texto-suave">
          {(destino && TEXTO_CONFIRMAR[destino]) ??
            `Pasará de «${NOMBRE_ESTADO_PEDIDO[pedido.estado]}» a «${destino ? NOMBRE_ESTADO_PEDIDO[destino] : ''}». El cliente verá el nuevo estado en su pedido.`}
        </p>
        {pideMotivo && (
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
    </section>
  );
}
