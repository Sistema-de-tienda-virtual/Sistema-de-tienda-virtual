import type { ReactNode } from 'react'

export function Notice({ tone = 'brand', title, children }: {
  tone?: 'brand' | 'danger' | 'success'
  title?: string
  children: ReactNode
}) {
  return (
    <div
      className={`notice notice--${tone}`}
      role={tone === 'danger' ? 'alert' : 'status'}
    >
      {title && <strong>{title}</strong>} {children}
    </div>
  )
}
