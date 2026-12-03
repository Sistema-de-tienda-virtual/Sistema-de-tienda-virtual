import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icono, Logo, type NombreIcono } from '../../componentes';
import { useSesion } from '../../estado/sesion';
import { INICIO_ROL, NOMBRE_ROL, type Rol } from '../../estado/tipos';

const DESCRIPCION: Record<Rol, { icono: NombreIcono; texto: string }> = {
  CLIENTE: { icono: 'bolsa', texto: 'Compra flores y sigue tus pedidos.' },
  EMPLEADO: { icono: 'caja', texto: 'Gestiona pedidos, inventario y registro de mermas.' },
  REPARTIDOR: { icono: 'camion', texto: 'Consulta entregas asignadas y actualiza su estado.' },
  ADMINISTRADOR: { icono: 'escudo', texto: 'Gestiona catálogo, usuarios y reportes.' },
};

const ORDEN: Rol[] = ['CLIENTE', 'EMPLEADO', 'REPARTIDOR', 'ADMINISTRADOR'];

/** A02 ¿Cómo deseas ingresar? Una cuenta puede tener varios roles (RN-G6). */
export default function SeleccionRol() {
  const { usuario, elegirRol } = useSesion();
  const navegar = useNavigate();
  const desde = (useLocation().state as { desde?: string } | null)?.desde;

  if (!usuario) return <Navigate to="/ingresar" replace />;

  function entrar(rol: Rol) {
    elegirRol(rol);
    // Si venía de una pantalla de ese mismo rol, regresa a ella; si no, a su inicio.
    const esDelRol = (ruta: string) =>
      rol === 'CLIENTE' ? !/^\/(admin|empleado|repartidor)/.test(ruta) : ruta.startsWith(INICIO_ROL[rol]);
    navegar(desde && esDelRol(desde) ? desde : INICIO_ROL[rol], { replace: true });
  }

  return (
    <div className="acceso acceso-centrado">
      <div style={{ position: 'relative', width: '100%', maxWidth: 1100 }}>
        <Logo />
        <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginTop: '1.5rem' }}>¿Cómo deseas ingresar?</h1>
        <p className="texto-suave">Selecciona el rol que vas a utilizar en Aroma de Rosas.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.5rem', margin: '2rem 0' }}>
          {ORDEN.filter((r) => usuario.roles.includes(r)).map((rol) => (
            <article key={rol} className="tarjeta" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="icono-circulo"><Icono nombre={DESCRIPCION[rol].icono} tamano={32} /></div>
              <h2>{NOMBRE_ROL[rol]}</h2>
              <p className="texto-suave">{DESCRIPCION[rol].texto}</p>
              <button type="button" className="boton boton-primario" onClick={() => entrar(rol)} style={{ marginTop: 'auto' }}>
                Ingresar como {NOMBRE_ROL[rol].toLowerCase()}
              </button>
            </article>
          ))}
        </div>
        <p className="texto-pequeno texto-suave">Elige una opción para continuar al módulo correspondiente.</p>
        <Link to="/cerrar-sesion">← Salir y volver al inicio de sesión</Link>
      </div>
    </div>
  );
}
