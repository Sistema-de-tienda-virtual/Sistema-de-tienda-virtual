import type { PaymentStatus } from '../types/payments'

const LABELS: Record<PaymentStatus, string> = {
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <span className={`payment-status payment-status--${status.toLowerCase()}`}>{LABELS[status]}</span>
}
