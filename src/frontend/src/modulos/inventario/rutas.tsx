import type { RutasModulo } from '../tipos';
import { InventoryEntry } from '../../inventory/InventoryEntry';
import { InventoryList } from '../../inventory/InventoryList';
import { InventoryMovements } from '../../inventory/InventoryMovements';
import { InventoryProductDetail } from '../../inventory/InventoryProductDetail';
import { InventoryWaste } from '../../inventory/InventoryWaste';
import { EmployeeInventorySelector } from './selector-empleado';
import { EmployeeDashboard } from '../../employees/EmployeeDashboard';
import '../responsabilidad-44.css';
import '../../pages/pages.css';

const rutas: RutasModulo = {
  admin: [
    { path: 'inventario', element: <InventoryList /> },
    { path: 'inventario/producto/:productId', element: <InventoryProductDetail /> },
    { path: 'inventario/movimientos/:productId', element: <InventoryMovements /> },
    { path: 'inventario/entrada/:productId', element: <InventoryEntry /> },
    { path: 'inventario/merma/:productId', element: <InventoryWaste /> },
  ],
  empleado: [
    { index: true, element: <EmployeeDashboard /> },
    { path: 'movimientos', element: <EmployeeInventorySelector mode="movimientos" /> },
    { path: 'movimientos/:productId', element: <InventoryMovements /> },
    { path: 'producto/:productId', element: <InventoryProductDetail /> },
    { path: 'merma', element: <EmployeeInventorySelector mode="merma" /> },
    { path: 'merma/:productId', element: <InventoryWaste /> },
  ],
};

export default rutas;
