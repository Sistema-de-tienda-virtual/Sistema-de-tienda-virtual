import type { RutasModulo } from '../tipos';
import { EnConstruccion } from '../../componentes';

/**
 * Módulo acceso: Registro, inicio y cierre de sesión, recuperación de contraseña y perfil.
 * Ver README.md de esta carpeta. Las pantallas se reemplazan por las reales.
 */
const rutas: RutasModulo = {
  publicas: [
    {
      path: 'ingresar/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Iniciar sesión" pantallas="A01, A04, A05" historias="HU-002" />
        </div>
      ),
    },
    {
      path: 'registro/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Crear cuenta" pantallas="A03" historias="HU-001" />
        </div>
      ),
    },
    {
      path: 'seleccionar-rol/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Selección de rol" pantallas="A02" historias="HU-002" />
        </div>
      ),
    },
    {
      path: 'recuperar-contrasena/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Recuperar contraseña" pantallas="A06, A07" historias="HU-005" />
        </div>
      ),
    },
    {
      path: 'restablecer-contrasena/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Nueva contraseña" pantallas="A08, A09" historias="HU-005" />
        </div>
      ),
    },
    {
      path: 'sin-autorizacion/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Sin autorización" pantallas="A10" />
        </div>
      ),
    },
    {
      path: 'sesion-expirada/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Sesión expirada" pantallas="A11" />
        </div>
      ),
    },
    {
      path: 'cerrar-sesion/*',
      element: (
        <div className="tienda-cuerpo">
          <EnConstruccion modulo="Cerrar sesión" pantallas="AD81" historias="HU-003" />
        </div>
      ),
    },
  ],
  sesion: [
    {
      path: 'perfil/*',
      element: <EnConstruccion modulo="Mi perfil" pantallas="AD80, R08 o C12" historias="HU-004" />,
    },
  ],
};

export default rutas;
