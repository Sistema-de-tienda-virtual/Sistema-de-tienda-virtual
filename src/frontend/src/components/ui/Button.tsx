import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  MouseEvent,
  ReactNode,
} from 'react'

type ButtonVariant = 'primary' | 'soft' | 'link'

type SharedProps = {
  variant?: ButtonVariant
  children: ReactNode
}

type NativeButtonProps = SharedProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>

type LinkProps = SharedProps & {
  to: string
  disabled?: boolean
  type?: never
  onClick?: AnchorHTMLAttributes<HTMLAnchorElement>['onClick']
  onAuxClick?: AnchorHTMLAttributes<HTMLAnchorElement>['onAuxClick']
} & Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    | 'className'
    | 'children'
    | 'href'
    | 'onClick'
    | 'onAuxClick'
    | 'type'
  >

type ButtonProps = NativeButtonProps | LinkProps

export function Button(props: ButtonProps) {
  const { variant = 'primary', children } = props
  const className = `button button--${variant}`

  if ('to' in props) {
    const {
      to,
      disabled = false,
      onClick,
      onAuxClick,
      type: _type,
      ...rest
    } = props

    void _type

    const preventDisabledNavigation = (
      event: MouseEvent<HTMLAnchorElement>,
    ) => {
      event.preventDefault()
      event.stopPropagation()
    }

    return (
      <a
        {...rest}
        className={className}
        href={disabled ? undefined : to}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : rest.tabIndex}
        draggable={disabled ? false : rest.draggable}
        onClick={(event) => {
          if (disabled) {
            preventDisabledNavigation(event)
            return
          }

          onClick?.(event)
        }}
        onAuxClick={(event) => {
          if (disabled) {
            preventDisabledNavigation(event)
            return
          }

          onAuxClick?.(event)
        }}
      >
        {children}
      </a>
    )
  }

  const { type = 'button', disabled, onClick, ...rest } = props

  return (
    <button
      {...rest}
      className={className}
      type={type}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
