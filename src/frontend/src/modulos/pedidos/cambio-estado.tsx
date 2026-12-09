import { useState } from 'react';
import { Alerta, Confirmacion } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import {
  ESTADOS_CANCELABLES,
  NOMBRE_ESTADO_PEDIDO,
  SIGUIENTE_ESTADO,
  servicioPedidos,
  type DetallePedido,
  type EstadoPedido,
} from './servicio';

/**
 * AD13 Cambiar estado, AD16 transición inválida, AD17 cancelar con confirmación y
 * AD18 resultado actualizado. HU-033. El backend valida el ciclo (RN-29); aquí solo
 * se ofrecen los pasos permitidos.
 */
export function CambioEstado({ pedido, alCambiar }: { pedido: DetallePedido; alCambiar: (p: DetallePedido) => void }) {
  const [destino, setDestino] = useState<EstadoPedido | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string>();
  const [falla, setFalla] = useState<string>();

  const siguiente = SIGUIENTE_ESTADO[pedido.estado];
  const cancelable = ESTADOS_CANCELABLES.includes(pedido.estado);
  const cancelando = destino === 'CANCELADO';

  async function confirmar() {
    if (!destino) return;
    setOcupado(true);
    setFalla(undefined);
    setAviso(undefined);
    try {
      const actualizado = await servicioPedidos.cambiarEstadoAdmin(pedido.id, destino);
      alCambiar(actualizado);
      setAviso(`El pedido ${actualizado.codigo} quedó en estado «${NOMBRE_ESTADO_PEDIDO[actualizado.estado]}».`);
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible cambiar el estado.');
    } finally {
      setOcupado(false);
      setDestino(null);
    }
  }

  return (
    <section className="tarjeta">
      <h2>Cambiar estado</h2>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {falla && <Alerta tipo="error" titulo="No se pudo cambiar el estado">{falla}</Alerta>}
      {!siguiente ? (
        <p className="texto-suave">
          El pedido está «{NOMBRE_ESTADO_PEDIDO[pedido.estado]}» y ya no cambia de estado.
        </p>
      ) : (
        <>
          <p className="texto-suave texto-pequeno">
            El pedido avanza un paso a la vez: Confirmado → En preparación → En camino → Entregado.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="boton boton-primario" disabled={ocupado} onClick={() => setDestino(siguiente)}>
              Marcar «{NOMBRE_ESTADO_PEDIDO[siguiente]}»
            </button>
            {cancelable && (
              <button type="button" className="boton boton-contorno" disabled={ocupado} onClick={() => setDestino('CANCELADO')}>
                Cancelar pedido
              </button>
            )}
          </div>
        </>
      )}

      <Confirmacion
        abierto={destino !== null}
        titulo={cancelando ? `¿Cancelar el pedido ${pedido.codigo}?` : `¿Marcar el pedido como «${destino ? NOMBRE_ESTADO_PEDIDO[destino] : ''}»?`}
        textoConfirmar={cancelando ? 'Cancelar pedido' : 'Confirmar cambio'}
        peligro={cancelando}
        ocupado={ocupado}
        alConfirmar={confirmar}
        alCancelar={() => setDestino(null)}
      >
        <p className="texto-suave">
          {cancelando
            ? 'El pedido pasará a «Cancelado» y no se podrá reactivar.'
            : `Pasará de «${NOMBRE_ESTADO_PEDIDO[pedido.estado]}» a «${destino ? NOMBRE_ESTADO_PEDIDO[destino] : ''}». El cliente verá el nuevo estado en su pedido.`}
        </p>
      </Confirmacion>
    </section>
  );
}
