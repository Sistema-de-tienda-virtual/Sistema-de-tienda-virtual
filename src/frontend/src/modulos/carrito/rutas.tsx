import type { RutasModulo } from '../tipos';
import { CarritoDeSesion } from './contexto-carrito';
import { ConfirmacionAgregado } from './confirmacion-agregado';
import { CartPage } from './pagina-carrito';

const rutas: RutasModulo = {
  cliente: [
    { path: 'carrito/producto-agregado', element: <ConfirmacionAgregado /> },
    {
      path: 'carrito',
      element: (
        <CarritoDeSesion>
          <CartPage />
        </CarritoDeSesion>
      ),
    },
  ],
};
export default rutas;
