export interface EmployeeSummary {
  pedidosPorPrepararEnTienda: number
  pedidosEnPreparacionEnTienda: number
  entregasEnCamino: number
  entregadasHoy: number
  productosStockBajo: number
  mermasHoy: number
  inventarioBajo: { idProducto: number; nombre: string; stockActual: number; umbralStockMinimo: number | null }[]
  actividadReciente: {
    idMovimiento: number
    idProducto: number
    producto: string
    tipo: string
    cantidad: number
    fecha: string
  }[]
  entregasAsignadas: {
    idPedido: number
    destinatario: string
    fechaEntrega: string
    franja: string
    estado: string
  }[]
}
