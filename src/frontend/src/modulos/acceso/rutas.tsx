import type { RutasModulo } from '../tipos';
import IniciarSesion from './iniciar-sesion';
import CrearCuenta from './crear-cuenta';
import SeleccionRol from './seleccion-rol';
import RecuperarContrasena from './recuperar-contrasena';
import NuevaContrasena from './nueva-contrasena';
import MiPerfil from './mi-perfil';
import { CerrarSesion, SesionExpirada, SinAutorizacion } from './mensajes-sesion';

/**
 * Módulo acceso: registro, inicio y cierre de sesión, recuperación de
 * contraseña y perfil (HU-001 a HU-005). Ver README.md de esta carpeta.
 */
const rutas: RutasModulo = {
  publicas: [
    { path: 'ingresar', element: <IniciarSesion /> },
    { path: 'registro', element: <CrearCuenta /> },
    { path: 'seleccionar-rol', element: <SeleccionRol /> },
    { path: 'recuperar-contrasena', element: <RecuperarContrasena /> },
    { path: 'restablecer-contrasena', element: <NuevaContrasena /> },
    { path: 'sin-autorizacion', element: <SinAutorizacion /> },
    { path: 'sesion-expirada', element: <SesionExpirada /> },
    { path: 'cerrar-sesion', element: <CerrarSesion /> },
  ],
  sesion: [{ path: 'perfil', element: <MiPerfil /> }],
};

export default rutas;
