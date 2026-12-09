export type PaymentStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO'

export interface PaymentRecord {
  idPago: number
  idPedido: number
  monto: number
  metodo: 'TARJETA' | 'TRANSFERENCIA' | 'CONTRAENTREGA'
  estado: PaymentStatus
  fechaHora: string
}

export interface PaymentSummary {
  total: number
  aprobados: number
  pendientes: number
  rechazados: number
  montoAprobado: number
  recientes: PaymentRecord[]
}

export interface CreatePendingPaymentInput {
  idPedido: number
  metodo: PaymentRecord['metodo']
  claveIdempotencia: string
}
