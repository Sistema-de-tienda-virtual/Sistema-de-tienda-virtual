export type ChipTone = 'brand' | 'warning' | 'success' | 'danger' | 'info'

export interface Page<T> {
  items: T[]
  page: number
  pageCount: number
  total: number
}
