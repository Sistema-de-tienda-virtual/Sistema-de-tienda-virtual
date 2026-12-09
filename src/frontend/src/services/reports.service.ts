import { api } from '../api/cliente'
import type { DateRange, OrderStatusCount, SalesReport, TopProduct } from '../types/reports'

export const reportsService = {
  sales(range: DateRange) {
    return api.get<SalesReport>('/reportes/ventas', { desde: range.from, hasta: range.to })
  },
  topProducts(range: DateRange, limit = 10) {
    return api.get<TopProduct[]>('/reportes/productos-mas-vendidos', {
      desde: range.from, hasta: range.to, limite: limit,
    })
  },
  ordersByStatus(range: DateRange) {
    return api.get<OrderStatusCount[]>('/reportes/pedidos-por-estado', { desde: range.from, hasta: range.to })
  },
}
