import type { CSSProperties, MouseEventHandler, ReactNode } from 'react'
import { cx } from './cx'
import { Portal } from './Portal'
import { useDialog } from './useDialog'

const noop = () => {}

/**
 * Le fond d'un ancien popup, devenu un vrai dialogue sans changer son allure : porté sur <body>, focus gardé
 * dedans, page derrière inerte, Échap et Retour qui ferment (s'il y a `onClose`), focus rendu à l'ouverture.
 * Pour un nouvel écran, préférer Sheet ou Modal.
 */
export function Overlay({
  onClose,
  onClick,
  className,
  style,
  label,
  children,
}: {
  /** Sans `onClose`, le dialogue attend une réponse : Échap et Retour ne le ferment pas. */
  onClose?: () => void
  /** Un clic n'importe où (par défaut : un clic sur le fond seul appelle `onClose`). */
  onClick?: MouseEventHandler<HTMLDivElement>
  className?: string
  style?: CSSProperties
  label?: string
  children: ReactNode
}) {
  const ref = useDialog<HTMLDivElement>(onClose ?? noop, { routed: !onClose })
  return (
    <Portal>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cx('outline-none', className)}
        style={style}
        onClick={
          onClick ??
          ((e) => {
            if (onClose && e.target === e.currentTarget) onClose()
          })
        }
      >
        {children}
      </div>
    </Portal>
  )
}
