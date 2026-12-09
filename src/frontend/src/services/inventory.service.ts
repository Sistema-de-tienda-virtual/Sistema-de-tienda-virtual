import { api } from '../api/cliente'

export interface InventoryRecord {
  idProducto: number
  nombre: string
  descripcion: string | null
  precio: number
  estadoProducto: 'ACTIVO' | 'INACTIVO'
  idCategoria: number
  categoria: string
  fechaIngreso: string | null
  vidaUtilEstimadaDias: number | null
  stockActual: number
  umbralStockMinimo: number | null
}

export type InventoryStockFilter = 'ALL' | 'AVAILABLE' | 'LOW' | 'EMPTY'

export interface InventoryPage<T> {
  items: T[]
  pagina: number
  tamano: number
  totalElementos: number
  totalPaginas: number
}

export interface InventoryMovementRecord {
  idMovimiento: number
  idProducto: number
  idUsuario: number
  idPedido: number | null
  tipo: 'ENTRADA' | 'VENTA' | 'MERMA'
  cantidad: number
  fecha: string
  motivo: string | null
  stockAnterior?: number | null
  stockActual?: number | null
}

export const inventoryService = {
  list(page = 0, size = 20, query = '', stock: InventoryStockFilter = 'ALL') {
    return api.get<InventoryPage<InventoryRecord>>('/inventario', {
      page, size, stock, q: query.trim() || undefined,
    })
  },
  get(productId: string) {
    return api.get<InventoryRecord>(`/inventario/${encodeURIComponent(productId)}`)
  },
  movements(productId: string, page = 0, size = 20, type?: InventoryMovementRecord['tipo']) {
    return api.get<InventoryPage<InventoryMovementRecord>>(
      `/inventario/${encodeURIComponent(productId)}/movimientos`, { page, size, tipo: type },
    )
  },
  registerEntry(productId: string, cantidad: number, motivo?: string) {
    return api.post<InventoryMovementRecord>(`/inventario/${encodeURIComponent(productId)}/entradas`, {
      cantidad, ...(motivo?.trim() ? { motivo: motivo.trim() } : {}),
    })
  },
  registerWaste(productId: string, cantidad: number, motivo: string) {
    return api.post<InventoryMovementRecord>(`/inventario/${encodeURIComponent(productId)}/mermas`, { cantidad, motivo })
  },
}
