import { api } from '../api/cliente'
import type { InventoryPage } from './inventory.service'
import type { DateRange } from '../types/reports'
import type { CreatePendingPaymentInput, PaymentRecord, PaymentStatus, PaymentSummary } from '../types/payments'

export const paymentsService = {
  summary(range: DateRange) {
    return api.get<PaymentSummary>('/pagos/resumen', { desde: range.from, hasta: range.to })
  },
  list(page = 0, size = 20, query?: string, status?: PaymentStatus, range?: Partial<DateRange>) {
    return api.get<InventoryPage<PaymentRecord>>('/pagos', {
      page, size, q: query?.trim() || undefined, estado: status,
      desde: range?.from, hasta: range?.to,
    })
  },
  createPending(input: CreatePendingPaymentInput) {
    return api.post<PaymentRecord>('/pagos/pendientes', input)
  },
  get(paymentId: string) {
    return api.get<PaymentRecord>(`/pagos/${encodeURIComponent(paymentId)}`)
  },
}
