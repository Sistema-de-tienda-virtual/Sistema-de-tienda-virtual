import type { RutasModulo } from '../tipos';
import { PaymentDetail } from '../../payments/PaymentDetail';
import { PaymentHistory } from '../../payments/PaymentHistory';
import { PaymentsList } from '../../payments/PaymentsList';
import '../responsabilidad-44.css';
import '../../pages/pages.css';

const rutas: RutasModulo = {
  admin: [
    { path: 'pagos', element: <PaymentsList /> },
    { path: 'pagos/historial', element: <PaymentHistory /> },
    { path: 'pagos/:reference', element: <PaymentDetail /> },
  ],
};

export default rutas;
