import { useState } from 'react';
import { Alerta, CampoSelect, Cargando, ErrorCarga } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { useCarga } from '../../utilidades/use-carga';
import { NOMBRE_ESTADO_PEDIDO, servicioPedidos, type DetallePedido } from './servicio';

/**
 * AD14 Asignar repartidor y AD15 sin repartidores disponibles. HU-034.
 * Solo se asigna o se cambia con el pedido En preparación; el backend lo valida (RN-25).
 */
export function AsignarRepartidor({ pedido, alCambiar }: { pedido: DetallePedido; alCambiar: (p: DetallePedido) => void }) {
  const editable = pedido.estado === 'EN_PREPARACION';
  const { datos: repartidores, cargando, error, recargar } = useCarga(
    () => (editable ? servicioPedidos.listarRepartidores() : Promise.resolve([])),
    [editable],
  );
  const [seleccion, setSeleccion] = useState('');
  const [errorCampo, setErrorCampo] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [falla, setFalla] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  const elegido = seleccion || (pedido.idRepartidor ? String(pedido.idRepartidor) : '');
  const cambio = elegido !== '' && Number(elegido) !== pedido.idRepartidor;

  async function guardar() {
    if (!elegido) return setErrorCampo('Selecciona un repartidor.');
    setOcupado(true);
    setErrorCampo(undefined);
    setFalla(undefined);
    setAviso(undefined);
    try {
      const actualizado = await servicioPedidos.asignarRepartidor(pedido.id, Number(elegido));
      alCambiar(actualizado);
      setSeleccion('');
      setAviso(`${actualizado.repartidor} quedó a cargo de la entrega del pedido ${actualizado.codigo}.`);
    } catch (err) {
      if (err instanceof ErrorApi && err.porCampo().idRepartidor) setErrorCampo(err.porCampo().idRepartidor);
      else setFalla(err instanceof ErrorApi ? err.message : 'No fue posible asignar el repartidor.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="tarjeta">
      <h2>Repartidor</h2>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {falla && <Alerta tipo="error">{falla}</Alerta>}
      {!editable ? (
        <p className="texto-suave">
          {pedido.estado === 'CONFIRMADO'
            ? 'El pedido debe estar en preparación antes de asignar repartidor.'
            : `${pedido.repartidor ?? 'Sin repartidor'}. Un pedido «${NOMBRE_ESTADO_PEDIDO[pedido.estado]}» ya no cambia de repartidor.`}
        </p>
      ) : cargando ? (
        <Cargando texto="Cargando repartidores…" />
      ) : error ? (
        <ErrorCarga mensaje={error} alReintentar={recargar} />
      ) : !repartidores?.length ? (
        <Alerta tipo="aviso" titulo="No hay repartidores disponibles">
          Crea o reactiva una cuenta con rol Repartidor en Usuarios y roles para poder asignar la entrega.
        </Alerta>
      ) : (
        <>
          <CampoSelect
            etiqueta={pedido.repartidor ? 'Cambiar repartidor' : 'Asignar repartidor'}
            value={elegido}
            error={errorCampo}
            onChange={(e) => setSeleccion(e.target.value)}
          >
            <option value="">Selecciona un repartidor</option>
            {repartidores.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </CampoSelect>
          <button type="button" className="boton boton-primario" onClick={guardar} disabled={ocupado || !cambio}>
            Guardar repartidor
          </button>
        </>
      )}
    </section>
  );
}
