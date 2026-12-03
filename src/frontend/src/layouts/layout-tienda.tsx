import { Link, NavLink, Outlet } from 'react-router-dom';
import { Logo } from '../componentes';
import { useSesion } from '../estado/sesion';
import { INICIO_ROL } from '../estado/tipos';

/**
 * Estructura de la tienda que ven el visitante y el cliente (V01, R01/C01...).
 * El catálogo y el carrito la completan con sus pantallas.
 */
export function LayoutTienda() {
  const { usuario, rolActivo } = useSesion();
  const esCliente = rolActivo === 'CLIENTE';

  return (
    <>
      <header className="tienda-cabecera">
        <Logo />
        <nav className="tienda-nav" aria-label="Navegación de la tienda">
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/catalogo">Catálogo</NavLink>
          <NavLink to="/carrito">Carrito</NavLink>
          {esCliente && <NavLink to="/mis-pedidos">Mis pedidos</NavLink>}
          {usuario ? (
            <>
              {rolActivo && !esCliente && <Link to={INICIO_ROL[rolActivo]}>Mi panel</Link>}
              <NavLink to="/perfil">Mi perfil</NavLink>
              <Link to="/cerrar-sesion">Cerrar sesión</Link>
            </>
          ) : (
            <>
              <Link to="/ingresar">Iniciar sesión</Link>
              <Link to="/registro" className="boton boton-primario boton-pequeno">Crear cuenta</Link>
            </>
          )}
        </nav>
      </header>
      <main className="tienda-cuerpo">
        <Outlet />
      </main>
      <footer className="tienda-pie">Aroma de Rosas · Floristería</footer>
    </>
  );
}
