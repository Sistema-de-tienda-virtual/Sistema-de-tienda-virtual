import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Notice } from '../components/ui/Notice'
import { inventoryService, type InventoryMovementRecord } from '../services/inventory.service'

export function InventoryEntry() {
  const { productId = '' } = useParams()
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState<InventoryMovementRecord | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSaving(true)
    try { setSaved(await inventoryService.registerEntry(productId, Number(quantity), reason)) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'No fue posible registrar la entrada.') }
    finally { setSaving(false) }
  }

  return <section className="page"><header className="page-heading"><div><span className="page-eyebrow">INVENTARIO / ENTRADAS</span><h1>Registrar entrada</h1><p>Producto #{productId}</p></div></header>
    {saved ? <><Notice tone="success" title="Entrada registrada">Movimiento #{saved.idMovimiento}; stock actualizado de {saved.stockAnterior ?? '—'} a {saved.stockActual ?? '—'} unidades.</Notice><p><Link to={`/admin/inventario/movimientos/${productId}`}>Consultar historial</Link> · <Link to="/admin/inventario">Volver al inventario</Link></p></> :
      <article className="content-card form-card"><form onSubmit={handleSubmit} className="app-form">
        <label>ID de producto<input value={productId} readOnly /></label>
        <label>Cantidad recibida<input type="number" min="1" step="1" required value={quantity} onChange={e => setQuantity(e.target.value)} /></label>
        <label>Motivo (opcional)<textarea maxLength={255} value={reason} onChange={e => setReason(e.target.value)} placeholder="Ej. recepción de proveedor" /></label>
        {error && <Notice tone="danger" title="No se registró la entrada">{error}</Notice>}
        <button className="app-button" type="submit" disabled={saving}>{saving ? 'Registrando…' : 'Registrar entrada'}</button>
      </form><Notice>La fecha la asigna el backend. El motivo se conserva en el movimiento si lo informas.</Notice></article>}
  </section>
}
