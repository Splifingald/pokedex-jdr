import { useId, type ReactNode } from 'react'
import { CloseIcon } from '@/components/icons/CloseIcon'
import { IconButton } from './Button'
import { cx } from './cx'
import { Portal } from './Portal'
import { useDialog } from './useDialog'

interface ModalProps {
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Un choix qui doit être fait : ni ✕, ni clic à côté (Échap et Retour ferment quand même s'il y a `onClose`). */
  dismissable?: boolean
  /** Une bannière au-dessus du titre (les règles d'une activité). */
  banner?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  tone?: 'cream' | 'gm'
  /** Couche des célébrations, au-dessus des feuilles et des autres dialogues. */
  moment?: boolean
}

/** Une décision courte ou un message : un panneau centré. */
export function Modal({ onClose, title, children, footer, dismissable = true, banner, size = 'md', tone = 'cream', moment }: ModalProps) {
  const ref = useDialog<HTMLDivElement>(onClose)
  const titleId = useId()
  return (
    <Portal>
      <div
        className={cx(
          'fixed inset-0 bg-black/60 flex items-center justify-center p-4 animate-[fade-in_0.15s_ease-out]',
          moment ? 'z-[var(--z-moment)]' : 'z-[var(--z-modal)]',
        )}
        onClick={(e) => {
          if (dismissable && e.target === e.currentTarget) onClose()
        }}
      >
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={cx(
            'relative w-full min-w-0 max-h-[90dvh] flex flex-col bg-cream text-ink rounded-[var(--radius-pixel)] border-[3px] shadow-[var(--shadow-pixel-lg)] outline-none overflow-hidden animate-[sheet-pop_0.2s_ease-out]',
            tone === 'gm' ? 'border-gm' : 'border-ink',
            size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-2xl' : 'max-w-md',
          )}
        >
          {banner}
          <div className="flex items-center gap-2 pl-4 pr-2 pt-3">
            <h2 id={titleId} className={cx('flex-1 min-w-0 text-xl font-bold leading-tight', tone === 'gm' && 'text-gm-ink')}>
              {title}
            </h2>
            {dismissable && (
              <IconButton label="Fermer" tone="ghost" onClick={onClose}>
                <CloseIcon className="w-5 h-5" />
              </IconButton>
            )}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-2 pb-4">{children}</div>
          {footer && <div className="shrink-0 px-4 pb-4 pt-1 flex flex-wrap gap-2 justify-end">{footer}</div>}
        </div>
      </div>
    </Portal>
  )
}
