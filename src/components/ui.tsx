import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { NavLink, Link } from 'react-router-dom'
import { CheckCircle, Info, WarningCircle, X } from '@phosphor-icons/react'
import { useI18n } from '../i18n'
import { initials } from '../lib/text'

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export function Avatar({
  src,
  name,
  size = 'md',
  className = '',
}: {
  src?: string
  name: string
  size?: AvatarSize
  className?: string
}) {
  return (
    <span className={`avatar avatar--${size} ${className}`} aria-hidden="true">
      {src ? <img src={src} alt="" /> : <span>{initials(name)}</span>}
    </span>
  )
}

type BadgeVariant =
  | 'neutral'
  | 'accent'
  | 'free'
  | 'paid'
  | 'private'
  | 'success'
  | 'warning'
  | 'danger'
  | 'outline'
  | 'demo'

export function Badge({
  children,
  variant = 'neutral',
  icon,
  className = '',
}: {
  children: ReactNode
  variant?: BadgeVariant
  icon?: ReactNode
  className?: string
}) {
  return (
    <span className={`badge badge--${variant} ${className}`}>
      {icon ? <span className="badge__icon">{icon}</span> : null}
      {children}
    </span>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
type ButtonSize = 'sm' | 'md' | 'lg'

export const buttonStyles = (variant: ButtonVariant = 'secondary', size: ButtonSize = 'md'): string =>
  `button button--${variant} button--${size}`

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  iconLeft?: ReactNode
  iconRight?: ReactNode
  loading?: boolean
  fullWidth?: boolean
}

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  iconLeft,
  iconRight,
  loading,
  fullWidth,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`${buttonStyles(variant, size)} ${fullWidth ? 'button--full' : ''} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {iconLeft ? <span className="button__icon">{iconLeft}</span> : null}
      <span>{loading ? '…' : children}</span>
      {iconRight ? <span className="button__icon">{iconRight}</span> : null}
    </button>
  )
}

export function IconButton({
  label,
  children,
  className = '',
  variant = 'ghost',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  children: ReactNode
  variant?: ButtonVariant
}) {
  return (
    <button
      className={`icon-button icon-button--${variant} ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  )
}

export function Kicker({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="kicker">
      {icon ? <span className="kicker__icon">{icon}</span> : null}
      {children}
    </div>
  )
}

export function SectionHeading({
  title,
  subtitle,
  action,
  className = '',
}: {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={`section-heading ${className}`}>
      <div className="section-heading__copy">
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {action ? <div className="section-heading__action">{action}</div> : null}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  className = '',
}: {
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <header className={`page-header ${className}`}>
      <div className="page-header__copy">
        {eyebrow ? <Kicker>{eyebrow}</Kicker> : null}
        <h1>{title}</h1>
        {subtitle ? <p className="page-header__subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </header>
  )
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className = '',
}: {
  icon?: ReactNode
  title: ReactNode
  body?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={`empty-state ${className}`}>
      {icon ? <div className="empty-state__icon">{icon}</div> : null}
      <h3>{title}</h3>
      {body ? <p>{body}</p> : null}
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
}) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previousActive = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => dialogRef.current?.focus(), 10)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousActive?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className={`modal modal--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="modal__header">
          <div>
            <h2 id="modal-title">{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <IconButton label={t('common.close')} onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export function Switch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'switch--on' : ''}`}
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
    >
      <span className="switch__thumb" />
    </button>
  )
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const bounded = Math.max(0, Math.min(1, value))
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(bounded * 100)} aria-label={label}>
      <span className="progress__fill" style={{ width: `${bounded * 100}%` }} />
    </div>
  )
}

export function Cover({
  src,
  alt,
  className = '',
}: {
  src: string
  alt: string
  className?: string
}) {
  return (
    <div className={`cover ${className}`}>
      <img src={src} alt={alt} />
    </div>
  )
}

export function TextLink({
  to,
  children,
  className = '',
}: {
  to: string
  children: ReactNode
  className?: string
}) {
  return (
    <Link to={to} className={`text-link ${className}`}>
      {children}
    </Link>
  )
}

export function NavItem({
  to,
  icon,
  label,
  end,
  badge,
  onClick,
}: {
  to: string
  icon: (active: boolean) => ReactNode
  label: string
  end?: boolean
  badge?: ReactNode
  onClick?: () => void
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) => `side-nav__link ${isActive ? 'side-nav__link--active' : ''}`}
    >
      {({ isActive }) => (
        <>
          <span className="side-nav__icon">{icon(isActive)}</span>
          <span className="side-nav__label">{label}</span>
          {badge ? <span className="side-nav__badge">{badge}</span> : null}
        </>
      )}
    </NavLink>
  )
}

type ToastTone = 'success' | 'error' | 'info'
interface Toast {
  id: number
  message: string
  tone: ToastTone
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [toasts, setToasts] = useState<Toast[]>([])
  const idRef = useRef(0)

  const toast = useCallback((message: string, tone: ToastTone = 'success') => {
    idRef.current += 1
    const id = idRef.current
    setToasts((current) => [...current, { id, message, tone }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id))
    }, 3800)
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {createPortal(
        <div className="toast-stack" aria-live="polite" aria-atomic="false">
          {toasts.map((item) => (
            <div key={item.id} className={`toast toast--${item.tone}`} role="status">
              <span className="toast__icon">
                {item.tone === 'success' ? <CheckCircle size={19} weight="fill" /> : null}
                {item.tone === 'error' ? <WarningCircle size={19} weight="fill" /> : null}
                {item.tone === 'info' ? <Info size={19} weight="fill" /> : null}
              </span>
              <span>{item.message}</span>
              <button
                className="toast__close"
                aria-label={t('common.dismiss')}
                onClick={() => setToasts((current) => current.filter((toastItem) => toastItem.id !== item.id))}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast must be used inside ToastProvider')
  return value
}

export function SidebarFooterLink({
  to,
  icon,
  label,
}: {
  to: string
  icon: ReactNode
  label: string
}) {
  return (
    <Link to={to} className="side-nav__footer-link">
      <span>{icon}</span>
      <span>{label}</span>
    </Link>
  )
}
