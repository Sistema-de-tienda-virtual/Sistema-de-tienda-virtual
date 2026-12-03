import type { RutasModulo } from '../tipos';
import ListadoProductos from './listado-productos';
import FormularioProducto from './formulario-producto';
import DetalleProducto from './detalle-producto';
import CategoriasOcasiones from './categorias-ocasiones';

/**
 * Módulo catalogo-admin: productos (HU-009 a HU-011), categorías y ocasiones (HU-012).
 * Ver README.md de esta carpeta.
 */
const rutas: RutasModulo = {
  admin: [
    { path: 'productos', element: <ListadoProductos /> },
    { path: 'productos/nuevo', element: <FormularioProducto /> },
    { path: 'productos/:id', element: <DetalleProducto /> },
    { path: 'productos/:id/editar', element: <FormularioProducto /> },
    { path: 'categorias', element: <CategoriasOcasiones /> },
  ],
};

export default rutas;
