import type { RutasModulo } from '../tipos';
import { Dashboard } from '../../pages/Dashboard';
import { SalesReport } from '../../reports/SalesReport';
import { TopProducts } from '../../reports/TopProducts';
import '../responsabilidad-44.css';
import '../../pages/pages.css';

const rutas: RutasModulo = {
  admin: [
    { index: true, element: <Dashboard /> },
    { path: 'reportes', element: <SalesReport /> },
    { path: 'reportes/productos-mas-vendidos', element: <TopProducts /> },
  ],
};

export default rutas;
