import { Route, Routes } from 'react-router-dom';
import { LayoutTienda } from '../../src/layouts/layout-tienda';
import { ProveedorSesion } from '../../src/estado/sesion';
import rutas from '../../src/modulos/catalogo/rutas';

export function AppCatalogo() {
  return (
    <ProveedorSesion>
      <Routes>
        <Route element={<LayoutTienda />}>
          {rutas.tienda?.map((ruta) =>
            ruta.index ? (
              <Route key="inicio" index element={ruta.element} />
            ) : (
              <Route key={ruta.path} path={ruta.path} element={ruta.element} />
            ),
          )}
        </Route>
      </Routes>
    </ProveedorSesion>
  );
}
