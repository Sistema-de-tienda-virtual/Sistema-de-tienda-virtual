import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSesion } from '../estado/sesion';
import type { Rol } from '../estado/tipos';

/**
 * Protege un grupo de rutas.
 * - Sin sesión: lleva a iniciar sesión (A01) y luego regresa.
 * - Con varios roles y ninguno elegido: lleva a la selección de rol (A02).
 * - Con un rol activo que no está permitido: muestra «Sin autorización» (A10).
 *
 * La seguridad real está en el backend (`requerirRol`); esto solo evita
 * mostrar pantallas que el usuario no puede usar.
 */
export function RutaProtegida({ roles }: { roles?: Rol[] }) {
  const { sesion, rolActivo } = useSesion();
  const ubicacion = useLocation();

  if (!sesion) return <Navigate to="/ingresar" replace state={{ desde: ubicacion.pathname }} />;
  if (!rolActivo) return <Navigate to="/seleccionar-rol" replace state={{ desde: ubicacion.pathname }} />;
  if (roles && !roles.includes(rolActivo)) return <Navigate to="/sin-autorizacion" replace />;
  return <Outlet />;
}
