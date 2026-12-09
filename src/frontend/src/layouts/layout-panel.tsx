import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icono } from '../componentes';
import { useSesion } from '../estado/sesion';
import { NOMBRE_ROL } from '../estado/tipos';
import { formatoFecha, iniciales } from '../utilidades/formato';

export interface ElementoMenu {
  texto: string;
  a: string;
  /** Marca activo solo con la ruta exacta (para la página de resumen). */
  exacto?: boolean;
}

/**
 * Estructura común de los paneles con menú lateral (administrador, empleado y
 * repartidor), según las pantallas AD del Figma.
 */
export function LayoutPanel({ subtitulo, menu }: { subtitulo: string; menu: ElementoMenu[] }) {
  const { usuario, rolActivo } = useSesion();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const ubicacion = useLocation();

  useEffect(() => setMenuAbierto(false), [ubicacion.pathname]);

  return (
    <div className="panel">
      <aside className={`panel-menu ${menuAbierto ? 'abierto' : ''}`} aria-label="Menú principal">
        <div className="panel-marca">
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <div>
            <strong>Aroma de Rosas</strong>
            <span>{subtitulo}</span>
          </div>
        </div>
        <div>
          <p className="panel-seccion">PRINCIPAL</p>
          <nav className="panel-nav">
            {menu.map((m) => (
              <NavLink key={m.a} to={m.a} end={m.exacto}>
                {m.texto}
              </NavLink>
            ))}
          </nav>
        </div>
        {usuario && (
          <div className="panel-usuario">
            <Link to="/perfil" className="panel-tarjeta-usuario">
              <span className="iniciales">{iniciales(usuario.nombre)}</span>
              <span>
                <strong>
                  {usuario.nombre.split(' ')[0]} · {rolActivo ? NOMBRE_ROL[rolActivo] : ''}
                </strong>
                <span>Mi perfil{usuario.roles.length > 1 ? ' / Cambiar rol' : ''}</span>
              </span>
            </Link>
            <Link to="/cerrar-sesion">Cerrar sesión</Link>
          </div>
        )}
      </aside>
      <div className="panel-contenido">
        <button
          type="button"
          className="boton boton-secundario boton-pequeno boton-menu-movil"
          style={{ margin: '1rem' }}
          onClick={() => setMenuAbierto((v) => !v)}
          aria-expanded={menuAbierto}
        >
          <Icono nombre="menu" tamano={18} /> Menú
        </button>
        <Outlet />
      </div>
    </div>
  );
}

/** Cabecera y cuerpo de una página dentro del panel. */
export function PaginaPanel({
  migas,
  titulo,
  descripcion,
  acciones,
  referencia,
  children,
}: {
  migas: string;
  titulo: string;
  descripcion?: string;
  acciones?: ReactNode;
  /** Requisitos que cubre la pantalla, como en el pie del Figma (ej. "RF-009"). */
  referencia?: string;
  children: ReactNode;
}) {
  return (
    <>
      <header className="panel-cabecera">
        <div className="panel-migas">
          <span>Floristería / {migas}</span>
          <span>{formatoFecha(new Date())}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1>{titulo}</h1>
            {descripcion && <p>{descripcion}</p>}
          </div>
          {acciones}
        </div>
      </header>
      <main className="panel-cuerpo">{children}</main>
      <footer className="panel-pie">
        <span>Aroma de Rosas · Floristería</span>
        {referencia && <span>{referencia}</span>}
      </footer>
    </>
  );
}

export const MENU_ADMINISTRADOR: ElementoMenu[] = [
  { texto: 'Resumen', a: '/admin', exacto: true },
  { texto: 'Pedidos', a: '/admin/pedidos' },
  { texto: 'Productos', a: '/admin/productos' },
  { texto: 'Categorías y ocasiones', a: '/admin/categorias' },
  { texto: 'Inventario', a: '/admin/inventario' },
  { texto: 'Pagos', a: '/admin/pagos' },
  { texto: 'Promociones', a: '/admin/promociones' },
  { texto: 'Usuarios y roles', a: '/admin/usuarios' },
  { texto: 'Consultas y reportes', a: '/admin/reportes' },
  { texto: 'Configuración', a: '/admin/configuracion' },
];

export const MENU_EMPLEADO: ElementoMenu[] = [
  { texto: 'Resumen', a: '/empleado', exacto: true },
  { texto: 'Pedidos en preparación', a: '/empleado/pedidos' },
  { texto: 'Movimientos', a: '/empleado/movimientos' },
  { texto: 'Registrar merma', a: '/empleado/merma' },
];

export const MENU_REPARTIDOR: ElementoMenu[] = [
  { texto: 'Resumen', a: '/repartidor', exacto: true },
  { texto: 'Mis entregas', a: '/repartidor/entregas' },
  { texto: 'Historial', a: '/repartidor/historial' },
];
