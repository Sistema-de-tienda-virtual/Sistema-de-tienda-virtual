import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Notice } from '../components/ui/Notice'
import { useLocation } from 'react-router'
import { inventoryService, type InventoryMovementRecord } from '../services/inventory.service'

export function InventoryWaste() {
  const { productId = '' } = useParams()
  const base = useLocation().pathname.startsWith('/empleado') ? '/empleado' : '/admin/inventario'
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<InventoryMovementRecord | null>(null)
  const [history, setHistory] = useState<InventoryMovementRecord[]>([])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSaving(true)
    try {
      const movement = await inventoryService.registerWaste(productId, Number(quantity), reason)
      try { setHistory((await inventoryService.movements(productId)).items) } catch { /* history error does not invalidate successful merma */ }
      setResult(movement)
    } catch (reasonError) {
      setError(reasonError instanceof Error ? reasonError.message : 'No fue posible registrar la merma.')
    } finally { setSaving(false) }
  }

  return <section className="page"><header className="page-heading"><div><span className="page-eyebrow">INVENTARIO / MERMAS</span><h1>{result ? 'Merma registrada' : 'Registrar merma'}</h1><p>Producto #{productId}</p></div></header>
    {result ? <>
      <Notice tone="success" title="Merma registrada">El backend confirmó el movimiento #{result.idMovimiento}.</Notice>
      <article className="content-card"><h2>Detalle del movimiento</h2><dl className="result-grid">
        <div><dt>Producto</dt><dd>#{result.idProducto}</dd></div><div><dt>Cantidad descontada</dt><dd>{result.cantidad}</dd></div>
        <div><dt>Motivo</dt><dd>{result.motivo ?? '—'}</dd></div><div><dt>Fecha</dt><dd>{new Intl.DateTimeFormat('es-CO', { dateStyle:'short', timeStyle:'short' }).format(new Date(result.fecha))}</dd></div>
        <div><dt>Responsable (ID)</dt><dd>{result.idUsuario}</dd></div><div><dt>Stock anterior</dt><dd>{result.stockAnterior ?? 'No informado por el servidor'}</dd></div>
        <div><dt>Stock actual</dt><dd>{result.stockActual ?? 'No informado por el servidor'}</dd></div>
      </dl></article>
      {history.length > 0 && <article className="content-card"><h2>Movimientos recientes</h2><div className="table-wrapper"><table className="table"><thead><tr><th>Fecha</th><th>Tipo</th><th>Motivo</th><th>Cantidad</th><th>Responsable (ID)</th></tr></thead><tbody>
        {history.map(item => <tr key={item.idMovimiento}><td>{new Intl.DateTimeFormat('es-CO', { dateStyle:'short', timeStyle:'short' }).format(new Date(item.fecha))}</td><td>{item.tipo}</td><td>{item.motivo ?? (item.idPedido ? `Pedido #${item.idPedido}` : '—')}</td><td>{item.cantidad}</td><td>{item.idUsuario}</td></tr>)}
      </tbody></table></div></article>}
      <p><Link to={`${base}/merma/${productId}`}>Registrar otra merma</Link> · <Link to={`${base}/movimientos/${productId}`}>Consultar historial</Link> · <Link to={base}>Volver al inventario</Link></p>
    </> : <article className="content-card form-card"><form onSubmit={handleSubmit} className="app-form">
      <label>ID de producto<input value={productId} readOnly /></label>
      <label>Cantidad de unidades<input type="number" min="1" step="1" required value={quantity} onChange={e => setQuantity(e.target.value)} /></label>
      <label>Motivo de la merma<select required value={reason} onChange={e => setReason(e.target.value)}><option value="">Seleccionar motivo</option><option>Deterioro</option><option>Daño</option><option>Vencimiento</option><option>Otro</option></select></label>
      {error && <Notice tone="danger" title="No se registró la merma">{error}</Notice>}
      <button className="app-button" type="submit" disabled={saving}>{saving ? 'Registrando…' : 'Registrar merma'}</button>
    </form><Notice>La identidad del responsable se resuelve en el backend. El contrato disponible no incluye observaciones adicionales.</Notice></article>}
  </section>
}
