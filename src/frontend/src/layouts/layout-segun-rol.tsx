import { useSesion } from '../estado/sesion';
import { LayoutPanel, MENU_ADMINISTRADOR, MENU_EMPLEADO, MENU_REPARTIDOR } from './layout-panel';
import { LayoutTienda } from './layout-tienda';

/**
 * Para pantallas que comparten todos los roles (por ejemplo «Mi perfil»):
 * el cliente las ve dentro de la tienda y el personal dentro de su panel.
 */
export function LayoutSegunRol() {
  const { rolActivo } = useSesion();
  switch (rolActivo) {
    case 'ADMINISTRADOR':
      return <LayoutPanel subtitulo="Panel de administración" menu={MENU_ADMINISTRADOR} />;
    case 'EMPLEADO':
      return <LayoutPanel subtitulo="Panel del empleado" menu={MENU_EMPLEADO} />;
    case 'REPARTIDOR':
      return <LayoutPanel subtitulo="Panel del repartidor" menu={MENU_REPARTIDOR} />;
    default:
      return <LayoutTienda />;
  }
}
