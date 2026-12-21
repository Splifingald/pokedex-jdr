import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cx } from './cx'

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'gold' | 'ghost' | 'blue'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-shell text-white border-ink',
  secondary: 'bg-cream-button text-ink border-ink',
  success: 'bg-[#bfe8cc] text-ink border-ink',
  danger: 'bg-[#e8b8b8] text-ink border-ink',
  gold: 'bg-gold text-ink border-ink',
  blue: 'bg-[#8fc5f0] text-ink border-ink',
  ghost: 'bg-transparent text-current border-transparent shadow-none',
}
// Hauteurs minimales en px réels : 44 px de cible au téléphone même en `sm`.
const SIZE: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3 text-sm gap-1.5',
  md: 'min-h-[48px] px-4 text-base gap-2',
  lg: 'min-h-[56px] px-5 text-lg gap-2',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: ReactNode
  /** Pourquoi c'est indisponible : affiché sous le bouton et lu avec lui. Rend le bouton inactif. */
  reason?: string | null
  loading?: boolean
  block?: boolean
}

/** Le bouton de l'app : bordure d'encre, ombre dure, il s'enfonce sur son ombre quand on appuie. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, reason, loading, block, className, children, disabled, type, ...rest },
  ref,
) {
  const off = disabled || !!reason || loading
  const btn = (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={off}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center rounded-[var(--radius-pixel)] border-2 font-bold leading-tight select-none',
        'shadow-[var(--shadow-pixel-sm)] transition-[transform,box-shadow,filter] duration-75',
        'enabled:hover:brightness-105 enabled:active:translate-x-[2px] enabled:active:translate-y-[2px] enabled:active:shadow-none',
        'disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed disabled:shadow-none',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-select',
        VARIANT[variant],
        SIZE[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children && <span className="min-w-0 truncate">{children}</span>}
    </button>
  )
  if (!reason) return btn
  return (
    <span className={cx('inline-flex flex-col gap-1', block && 'w-full')}>
      {btn}
      <span className="text-xs text-center opacity-90">{reason}</span>
    </span>
  )
})

function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block w-4 h-4 border-2 border-current border-r-transparent rounded-full animate-spin"
    />
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Ce que fait le bouton, pour les lecteurs d'écran et l'infobulle. */
  label: string
  children: ReactNode
  tone?: 'cream' | 'ghost' | 'dark'
}

/** Un bouton à icône seule, 44 px. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, tone = 'cream', className, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      aria-label={label}
      title={label}
      className={cx(
        'relative inline-flex items-center justify-center shrink-0 w-[44px] h-[44px] rounded-[var(--radius-pixel)] transition-all',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-select',
        tone === 'cream' &&
          'bg-cream border-2 border-ink text-ink shadow-[var(--shadow-pixel-sm)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]',
        tone === 'ghost' && 'text-current hover:bg-black/10 active:bg-black/15',
        tone === 'dark' && 'bg-black/25 text-cream border-2 border-ink hover:bg-black/35',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})
