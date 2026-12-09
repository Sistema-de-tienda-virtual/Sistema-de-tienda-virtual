import { Button } from './Button'

interface EmptyStateProps {
  title: string
  description: string
  hint?: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyState({
  title,
  description,
  hint,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="card empty">
      <span className="empty__icon" aria-hidden>
        {'\u2315'}
      </span>

      <h3>{title}</h3>

      <p>{description}</p>

      {hint && (
        <p className="empty__hint">
          {hint}
        </p>
      )}

      {actionLabel && (
        <Button variant="soft" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
