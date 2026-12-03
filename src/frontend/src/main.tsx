import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { ProveedorSesion } from './estado/sesion';
import { enrutador } from './rutas';
import { EVENTO_SESION_EXPIRADA } from './api/cliente';
import './estilos/tokens.css';
import './estilos/base.css';
import './estilos/componentes.css';
import './estilos/layouts.css';

// A11: si la API responde que la sesión venció, se muestra la pantalla de sesión expirada.
window.addEventListener(EVENTO_SESION_EXPIRADA, () => {
  if (!window.location.pathname.startsWith('/sesion-expirada')) enrutador.navigate('/sesion-expirada');
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProveedorSesion>
      <RouterProvider router={enrutador} />
    </ProveedorSesion>
  </StrictMode>,
);
