export interface DateRange {
  from: string
  to: string
}

export interface SalesReport {
  totalVendido: number
  cantidadPedidos: number
  desde: string
  hasta: string
  ventasPorSemana: { semanaInicio: string; totalVendido: number; cantidadPedidos: number }[]
}

export interface TopProduct {
  idProducto: number
  producto: string
  unidadesVendidas: number
  ventasProducto: number
}

export interface OrderStatusCount {
  estado: string
  cantidad: number
}

export interface DashboardData {
  ventasEntregadasHoy: number
  pedidosEntregadosHoy: number
  cantidadPedidos: number
  pedidosPorEstado: Record<string, number>
  productosStockBajo: number
  inventarioBajo: { idProducto: number; nombre: string; stockActual: number; umbralStockMinimo: number | null }[]
  pedidosRecientes: { idPedido: number; destinatario: string; fechaEntrega: string | null; franja: string; estado: string }[]
  actividadReciente: {
    idMovimiento: number
    idProducto: number
    producto: string
    tipo: string
    cantidad: number
    fecha: string
    idUsuario: number
    responsable: string
  }[]
}
