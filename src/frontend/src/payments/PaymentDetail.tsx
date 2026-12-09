import { Link, useParams } from 'react-router'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { paymentsService } from '../services/payments.service'
import { formatCurrency } from '../utils/format'
import { PaymentStatusBadge } from './PaymentStatusBadge'

export function PaymentDetail() {
  const { reference = '' } = useParams()
  const state = useAsync(() => paymentsService.get(reference), [reference])
  const payment = state.data
  return <section className="page"><header className="page-heading"><div>
    <span className="page-eyebrow">PAGOS / DETALLE</span><h1>Detalle del pago</h1><p>ID de pago: {reference}</p>
  </div><Link to="/admin/pagos/historial" className="secondary-button">Volver al historial</Link></header>
    {state.loading && !payment && <Notice>Consultando el pago…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo consultar el pago">{state.error.message}<Link to="/ingresar"> Iniciar sesión</Link></Notice>}
    {payment && <article className="content-card"><h2>Pago #{payment.idPago}</h2>
      <dl className="result-grid">
        <div><dt>Pedido asociado</dt><dd>#{payment.idPedido}</dd></div>
        <div><dt>Monto</dt><dd>{formatCurrency(payment.monto)}</dd></div>
        <div><dt>Método</dt><dd>{payment.metodo}</dd></div>
        <div><dt>Estado</dt><dd><PaymentStatusBadge status={payment.estado} /></dd></div>
        <div><dt>Fecha y hora</dt><dd>{new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short'}).format(new Date(payment.fechaHora))}</dd></div>
      </dl>
      <Notice>El modelo actual no almacena referencia externa, respuesta del simulador ni observaciones del proveedor.</Notice>
    </article>}
  </section>
}
