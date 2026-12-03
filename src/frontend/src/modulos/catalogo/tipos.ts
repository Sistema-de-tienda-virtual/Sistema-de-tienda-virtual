export type Availability =
  'DISPONIBLE' | 'AGOTADO' | 'INVENTARIO_NO_DISPONIBLE';
export type Label = { id: string; nombre: string };

export type Product = Label & {
  precio: string;
  categoria: Label;
  imagenUrl: string;
  disponibilidad: Availability;
};

export type ProductDetail = Product & {
  descripcion: string;
  ocasiones: Label[];
};
export type CatalogPagination = {
  pagina: number;
  cantidadPorPagina: number;
  totalProductos: number;
  totalPaginas: number;
};

export type CatalogResponse = {
  paginacion?: CatalogPagination;
  items: Product[];
  filtros: { categorias: Label[]; ocasiones: Label[] };
};
