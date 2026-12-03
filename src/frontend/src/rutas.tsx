import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { modulos } from './modulos';
import type { RutasModulo } from './modulos/tipos';
import { LayoutPanel, MENU_ADMINISTRADOR, MENU_EMPLEADO, MENU_REPARTIDOR } from './layouts/layout-panel';
import { LayoutTienda } from './layouts/layout-tienda';
import { RutaProtegida } from './layouts/ruta-protegida';
import { LayoutSegunRol } from './layouts/layout-segun-rol';
import { EnConstruccion } from './componentes';

/** Junta las rutas de una zona de todos los módulos. */
function zona(nombre: keyof RutasModulo): RouteObject[] {
  return modulos.flatMap((m) => m[nombre] ?? []);
}

export const enrutador = createBrowserRouter([
  ...zona('publicas'),
  {
    element: <LayoutTienda />,
    children: [
      ...zona('tienda'),
      {
        element: <RutaProtegida roles={['CLIENTE']} />,
        children: zona('cliente'),
      },
    ],
  },
  {
    // Pantallas de cualquier rol (perfil): tienda para el cliente, panel para el personal.
    element: <RutaProtegida />,
    children: [{ element: <LayoutSegunRol />, children: zona('sesion') }],
  },
  {
    path: '/admin',
    element: <RutaProtegida roles={['ADMINISTRADOR']} />,
    children: [{ element: <LayoutPanel subtitulo="Panel de administración" menu={MENU_ADMINISTRADOR} />, children: zona('admin') }],
  },
  {
    path: '/empleado',
    element: <RutaProtegida roles={['EMPLEADO']} />,
    children: [{ element: <LayoutPanel subtitulo="Panel del empleado" menu={MENU_EMPLEADO} />, children: zona('empleado') }],
  },
  {
    path: '/repartidor',
    element: <RutaProtegida roles={['REPARTIDOR']} />,
    children: [{ element: <LayoutPanel subtitulo="Panel del repartidor" menu={MENU_REPARTIDOR} />, children: zona('repartidor') }],
  },
  {
    path: '/no-encontrada',
    element: (
      <div className="tienda-cuerpo">
        <EnConstruccion modulo="Página no encontrada" />
      </div>
    ),
  },
  { path: '*', element: <Navigate to="/no-encontrada" replace /> },
]);
