import { api } from '../../api/cliente';

export interface Producto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  precio: number;
  fechaIngreso: string;
  vidaUtilDias: number | null;
  estado: 'ACTIVO' | 'INACTIVO';
  idCategoria: number;
  categoria: string;
  stock: number;
  umbralStockMinimo: number | null;
  ocasiones: number[];
  nombresOcasiones: string;
}

export interface DatosProducto {
  nombre: string;
  descripcion: string;
  precio: number;
  idCategoria: number;
  ocasiones: number[];
  fechaIngreso: string;
  vidaUtilDias: number;
  stockInicial?: number;
}

export interface Etiqueta {
  id: number;
  nombre: string;
  estado: 'ACTIVA' | 'INACTIVA';
  productos: number;
}

export type TipoEtiqueta = 'categorias' | 'ocasiones';

export const servicioCatalogoAdmin = {
  listarProductos: (filtros: { busqueda?: string; categoria?: string; estado?: string }) => api.get<Producto[]>('/admin/productos', filtros),
  obtenerProducto: (id: number) => api.get<Producto>(`/admin/productos/${id}`),
  crearProducto: (datos: DatosProducto) => api.post<Producto>('/admin/productos', datos),
  editarProducto: (id: number, datos: DatosProducto) => api.put<Producto>(`/admin/productos/${id}`, datos),
  cambiarEstadoProducto: (id: number, estado: Producto['estado']) => api.patch<Producto>(`/admin/productos/${id}/estado`, { estado }),

  listarEtiquetas: (tipo: TipoEtiqueta) => api.get<Etiqueta[]>(`/admin/${tipo}`),
  crearEtiqueta: (tipo: TipoEtiqueta, nombre: string) => api.post<Etiqueta>(`/admin/${tipo}`, { nombre }),
  renombrarEtiqueta: (tipo: TipoEtiqueta, id: number, nombre: string) => api.put<Etiqueta>(`/admin/${tipo}/${id}`, { nombre }),
  cambiarEstadoEtiqueta: (tipo: TipoEtiqueta, id: number, estado: Etiqueta['estado']) =>
    api.patch<Etiqueta>(`/admin/${tipo}/${id}/estado`, { estado }),
};
