import type { RutasModulo } from '../tipos';
import ListadoUsuarios from './listado-usuarios';
import CrearUsuario from './crear-usuario';
import DetalleUsuario from './detalle-usuario';

/** Módulo usuarios: cuentas del personal y roles (HU-006). Ver README.md de esta carpeta. */
const rutas: RutasModulo = {
  admin: [
    { path: 'usuarios', element: <ListadoUsuarios /> },
    { path: 'usuarios/nuevo', element: <CrearUsuario /> },
    { path: 'usuarios/:id', element: <DetalleUsuario /> },
  ],
};

export default rutas;
