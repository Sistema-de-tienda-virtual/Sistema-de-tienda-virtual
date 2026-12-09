import { Link } from 'react-router-dom';
import { Icono } from '../../componentes';
import { useSesion } from '../../estado/sesion';
import { formatoFecha } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from '../pedidos/estado-pedido';
import { ProgresoPedido } from '../pedidos/progreso-pedido';
import { servicioPedidos } from '../pedidos/servicio';
import { HeroInicio, InicioVisitante, PortadaTienda } from './vista-inicio-visitante';
import './inicio-cliente.css';

const ESTADOS_CERRADOS = ['ENTREGADO', 'CANCELADO'];

/**
 * R01: seguimiento del pedido más reciente que sigue en curso (HU-030 CA-2).
 * Usa GET /api/pedidos/mios del módulo pedidos; si no hay ninguno en curso lleva al historial.
 */
function SeguimientoPedido() {
  const { datos, cargando, error } = useCarga(() => servicioPedidos.listarMios(), []);
  const enCurso = datos?.find((p) => !ESTADOS_CERRADOS.includes(p.estado));

  let contenido;
  if (cargando) {
    contenido = <p>Consultando tus pedidos…</p>;
  } else if (error) {
    contenido = <p>No pudimos consultar tus pedidos en este momento.</p>;
  } else if (!enCurso) {
    contenido = (
      <p>
        No tienes pedidos en curso.{' '}
        {datos?.length ? (
          <Link to="/mis-pedidos">Ver mis pedidos</Link>
        ) : (
          <Link to="/catalogo">Explorar el catálogo</Link>
        )}
      </p>
    );
  } else {
    contenido = (
      <>
        <p>
          Pedido <strong>{enCurso.codigo}</strong> para {enCurso.destinatario} · entrega el{' '}
          {formatoFecha(enCurso.fechaEntrega)} <EstadoPedidoEtiqueta estado={enCurso.estado} />
        </p>
        <ProgresoPedido estado={enCurso.estado} />
      </>
    );
  }

  return (
    <section className="inicio-seguimiento" aria-labelledby="inicio-seguimiento-titulo">
      <span className="inicio-seguimiento__icono" aria-hidden="true">
        <Icono nombre="caja" tamano={22} />
      </span>
      <div className="inicio-seguimiento__cuerpo">
        <h2 id="inicio-seguimiento-titulo">Seguimiento de tu pedido</h2>
        {contenido}
      </div>
      {enCurso && (
        <Link className="boton boton-secundario boton-pequeno" to={`/mis-pedidos/${enCurso.id}`}>
          Ver pedido
        </Link>
      )}
    </section>
  );
}

export function InicioTienda() {
  const { usuario, rolActivo } = useSesion();
  if (!usuario || rolActivo !== 'CLIENTE') return <InicioVisitante />;

  const nombre = usuario.nombre.trim().split(/\s+/)[0];
  return (
    <PortadaTienda
      hero={<HeroInicio nombre={nombre} />}
      // key: al cambiar de cuenta se vuelve a consultar y no quedan pedidos de la anterior.
      seguimiento={<SeguimientoPedido key={usuario.id} />}
    />
  );
}
