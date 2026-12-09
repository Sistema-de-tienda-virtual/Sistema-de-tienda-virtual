export type MovementType = 'entrada' | 'salida' | 'merma' | 'venta'

export interface InventoryItem {
  name: string
  available: number
  threshold: number | null
  estimatedExpiry: string
}

export interface InventoryMovement {
  occurredAt: string
  type: MovementType
  detail?: string
  quantity: number
  balance: number
  responsible: string
}

export interface MovementInput {
  productId: string
  type: MovementType
  quantity: number
  date: string
  note?: string
}

export interface WasteInput {
  productId: string
  quantity: number
  reason: string
  note?: string
}

export interface WasteRecord extends WasteInput {
  code: string
  occurredAt: string
  responsible: string
  productName: string
  previousStock: number
  currentStock: number
}
