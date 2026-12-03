import { Outlet } from 'react-router-dom';
import { CabeceraTienda } from './cabecera-tienda';
import { PieTienda } from './pie-tienda';

export function LayoutTienda() {
  return (
    <div className="layout-tienda">
      <CabeceraTienda />
      <main className="tienda-cuerpo">
        <Outlet />
      </main>
      <PieTienda />
    </div>
  );
}
