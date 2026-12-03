import { useEffect, useState, type FormEvent } from 'react';
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { Icono } from '../componentes';
import { useSesion } from '../estado/sesion';
import { INICIO_ROL } from '../estado/tipos';
import { useOptionalCart } from '../modulos/carrito/contexto-carrito';
import { MarcaTienda } from './marca-tienda';

function BuscadorTienda({
  ambitoCliente = false,
}: {
  ambitoCliente?: boolean;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const query = params.get('busqueda') ?? '';
  const [draft, setDraft] = useState({ source: query, value: query });
  if (draft.source !== query) setDraft({ source: query, value: query });
  const value = draft.source === query ? draft.value : query;
  const normalized = value.trim();
  const tooLong = [...normalized].length > 150;

  useEffect(() => {
    if (location.pathname !== '/catalogo' || normalized === query || tooLong)
      return;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      next.delete('pagina');
      if (normalized) next.set('busqueda', normalized);
      else next.delete('busqueda');
      setParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [location.pathname, normalized, params, query, setParams, tooLong]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tooLong) return;

    const next = new URLSearchParams();
    if (
      location.pathname === '/catalogo' ||
      location.pathname.startsWith('/producto/')
    ) {
      for (const key of ['categoria', 'ocasion', 'precioMin', 'precioMax']) {
        const filter = params.get(key);
        if (filter) next.set(key, filter);
      }
    }
    if (normalized) next.set('busqueda', normalized);
    const search = next.toString();
    navigate({ pathname: '/catalogo', search: search ? `?${search}` : '' });
  }

  return (
    <form className="tienda-buscador" role="search" onSubmit={submit}>
      <label className="solo-lectores" htmlFor="tienda-busqueda">
        {ambitoCliente ? 'Buscar en toda la tienda' : 'Buscar por nombre'}
      </label>
      <Icono nombre="buscar" tamano={18} />
      <input
        id="tienda-busqueda"
        type="search"
        value={value}
        placeholder="Buscar rosas y ramos"
        aria-invalid={tooLong}
        aria-describedby={tooLong ? 'tienda-busqueda-error' : undefined}
        onChange={(event) =>
          setDraft({ source: query, value: event.target.value })
        }
      />
      {tooLong && (
        <span
          className="tienda-buscador__error"
          id="tienda-busqueda-error"
          role="alert"
        >
          La búsqueda admite hasta 150 caracteres.
        </span>
      )}
    </form>
  );
}

function ContadorCarrito() {
  const estado = useOptionalCart();
  if (!estado) return null;
  if (estado.loadError) {
    return (
      <span
        className="tienda-carrito__error"
        role="status"
        aria-label={estado.loadError}
        title={estado.loadError}
      >
        !
      </span>
    );
  }
  if (!estado.cart) return null;
  return (
    <span className="tienda-carrito__contador">
      {estado.cart.cantidadTotal}
    </span>
  );
}

function iniciales(nombre: string) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0] ?? '')
    .join('')
    .toLocaleUpperCase('es-CO');
}

export function CabeceraTienda() {
  const { sesion, usuario, rolActivo } = useSesion();
  const { pathname } = useLocation();
  const esCliente = Boolean(sesion && rolActivo === 'CLIENTE');
  const catalogoCliente = esCliente && pathname === '/catalogo';
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => setMenuAbierto(false), [pathname]);

  return (
    <>
      <div className="tienda-barra-envios">
        <div className="tienda-contenedor tienda-barra-envios__contenido">
          <Icono nombre="camion" tamano={16} />
          <span>
            Envío gratis desde $150.000 · Entrega el mismo día pidiendo antes de
            las 2 p. m.
          </span>
        </div>
      </div>
      <header className="tienda-cabecera">
        <div
          className={`tienda-contenedor tienda-cabecera__contenido${
            catalogoCliente ? ' tienda-cabecera__contenido--c02' : ''
          }`}
        >
          <MarcaTienda />
          <nav
            id="tienda-navegacion"
            className={`tienda-nav${menuAbierto ? ' tienda-nav--abierto' : ''}`}
            aria-label="Navegación de la tienda"
          >
            <NavLink to="/" end onClick={() => setMenuAbierto(false)}>
              Inicio
            </NavLink>
            <NavLink to="/catalogo" onClick={() => setMenuAbierto(false)}>
              Catálogo
            </NavLink>
            {esCliente && (
              <NavLink to="/mis-pedidos" onClick={() => setMenuAbierto(false)}>
                Mis pedidos
              </NavLink>
            )}
            {usuario && rolActivo && !esCliente && (
              <Link
                to={INICIO_ROL[rolActivo]}
                onClick={() => setMenuAbierto(false)}
              >
                Mi panel
              </Link>
            )}
            {usuario ? (
              <Link to="/cerrar-sesion" onClick={() => setMenuAbierto(false)}>
                Cerrar sesión
              </Link>
            ) : (
              <Link
                to="/registro"
                className="tienda-nav__registro--movil"
                onClick={() => setMenuAbierto(false)}
              >
                Crear cuenta
              </Link>
            )}
          </nav>
          <BuscadorTienda ambitoCliente={catalogoCliente} />
          <div className="tienda-cabecera__acciones">
            <Link
              to="/carrito"
              className="tienda-carrito"
              aria-label="Carrito de compras"
            >
              <Icono nombre="bolsa" tamano={20} />
              <span className="tienda-carrito__texto">Carrito</span>
              {esCliente && sesion && <ContadorCarrito />}
            </Link>
            {usuario ? (
              <Link
                to="/perfil"
                className="tienda-cuenta"
                aria-label={`Mi cuenta: ${usuario.nombre}`}
              >
                <span className="tienda-cuenta__avatar" aria-hidden="true">
                  {iniciales(usuario.nombre)}
                </span>
                <span className="tienda-cuenta__datos">
                  <span>{usuario.nombre}</span>
                  <small>Mi cuenta</small>
                </span>
              </Link>
            ) : (
              <Link
                to="/ingresar"
                className="tienda-cuenta tienda-cuenta--visitante"
              >
                Ingresar
              </Link>
            )}
            {!usuario && (
              <Link
                to="/registro"
                className="tienda-cuenta tienda-cuenta--registrar"
              >
                Crear cuenta
              </Link>
            )}
          </div>
          <button
            type="button"
            className="tienda-menu-movil"
            aria-label={menuAbierto ? 'Cerrar navegación' : 'Abrir navegación'}
            aria-expanded={menuAbierto}
            aria-controls="tienda-navegacion"
            onClick={() => setMenuAbierto((abierto) => !abierto)}
          >
            <Icono nombre={menuAbierto ? 'cerrar' : 'menu'} tamano={22} />
          </button>
        </div>
      </header>
    </>
  );
}
