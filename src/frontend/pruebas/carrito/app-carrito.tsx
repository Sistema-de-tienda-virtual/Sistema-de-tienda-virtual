import { Route, Routes } from 'react-router-dom';
import { LayoutTienda } from '../../src/layouts/layout-tienda';
import { ProveedorSesion } from '../../src/estado/sesion';
import { RutaProtegida } from '../../src/layouts/ruta-protegida';
import carrito from '../../src/modulos/carrito/rutas';
import rutas from '../../src/modulos/catalogo/rutas';

export function AppCarrito() {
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
          <Route element={<RutaProtegida roles={['CLIENTE']} />}>
            {carrito.cliente?.map((ruta) => (
              <Route key={ruta.path} path={ruta.path} element={ruta.element} />
            ))}
          </Route>
        </Route>
        <Route path="/ingresar" element={<h1>Iniciar sesión</h1>} />
      </Routes>
    </ProveedorSesion>
  );
}
