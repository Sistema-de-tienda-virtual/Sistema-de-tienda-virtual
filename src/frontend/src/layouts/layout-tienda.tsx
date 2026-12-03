import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CarritoDeSesion } from '../modulos/carrito/contexto-carrito';
import { useSesion } from '../estado/sesion';
import { consumirRetornoVisitante } from '../modulos/catalogo/retorno-visitante';
import { CabeceraTienda } from './cabecera-tienda';
import { PieTienda } from './pie-tienda';

export function LayoutTienda() {
  const { sesion, rolActivo } = useSesion();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const destino = consumirRetornoVisitante(
      pathname,
      Boolean(sesion && rolActivo === 'CLIENTE'),
    );
    if (destino) navigate(destino, { replace: true });
  }, [navigate, pathname, rolActivo, sesion]);
  const tienda = (
    <div className="layout-tienda">
      <CabeceraTienda />
      <main className="tienda-cuerpo">
        <Outlet />
      </main>
      <PieTienda />
    </div>
  );
  return sesion && rolActivo === 'CLIENTE' ? (
    <CarritoDeSesion>{tienda}</CarritoDeSesion>
  ) : (
    tienda
  );
}
