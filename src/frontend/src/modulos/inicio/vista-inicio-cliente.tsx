import { Icono } from '../../componentes';
import { useSesion } from '../../estado/sesion';
import { HeroInicio, InicioVisitante, PortadaTienda } from './vista-inicio-visitante';
import './inicio-cliente.css';

function SeguimientoPendiente() {
  return (
    <section className="inicio-seguimiento" aria-labelledby="inicio-seguimiento-titulo">
      <span className="inicio-seguimiento__icono" aria-hidden="true">
        <Icono nombre="caja" tamano={22} />
      </span>
      <div>
        <h2 id="inicio-seguimiento-titulo">Seguimiento de tu pedido</h2>
        <p>El seguimiento de pedidos aún no está disponible.</p>
      </div>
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
      seguimiento={<SeguimientoPendiente />}
    />
  );
}
