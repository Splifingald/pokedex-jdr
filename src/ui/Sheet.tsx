import { useId, type ReactNode } from 'react'
import { CloseIcon } from '@/components/icons/CloseIcon'
import { IconButton } from './Button'
import { cx } from './cx'
import { Portal } from './Portal'
import { useDialog } from './useDialog'

interface SheetProps {
  onClose: () => void
  /** Le titre (lu par les lecteurs d'écran). `hideTitle` le garde pour eux seuls quand l'en-tête est dessiné à part. */
  title: ReactNode
  hideTitle?: boolean
  /** Épinglé sous le titre : filtres, onglets. */
  head?: ReactNode
  /** Épinglé en bas : les actions. */
  footer?: ReactNode
  children: ReactNode
  /** Largeur du panneau sur PC. */
  wide?: boolean
  className?: string
  /** La feuille a sa propre adresse : le Retour du téléphone change de page (voir useDialog). */
  routed?: boolean
}

/**
 * Tout ce qu'on ouvre depuis un écran : une fiche, une liste, un choix. Au téléphone elle monte du bas (90 % au
 * plus, poignée, ✕), sur PC c'est un panneau ancré à droite sur toute la hauteur. Le corps défile, la tête et le pied
 * restent en place.
 */
export function Sheet({ onClose, title, hideTitle, head, footer, children, wide, className, routed }: SheetProps) {
  const ref = useDialog<HTMLDivElement>(onClose, { routed })
  const titleId = useId()
  return (
    <Portal>
      <div
        className="fixed inset-0 z-[var(--z-sheet)] bg-black/55 flex items-end lg:items-stretch lg:justify-end animate-[fade-in_0.15s_ease-out]"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={cx(
            'relative bg-cream text-ink w-full min-w-0 flex flex-col outline-none',
            'max-h-[90dvh] rounded-t-2xl border-t-4 border-ink shadow-[0_-6px_0_rgba(0,0,0,0.3)] animate-[sheet-up_0.22s_ease-out]',
            'lg:max-h-none lg:h-full lg:rounded-none lg:rounded-l-xl lg:border-t-0 lg:border-l-4 lg:animate-[sheet-left_0.22s_ease-out]',
            wide ? 'lg:w-[640px]' : 'lg:w-[520px]',
            className,
          )}
        >
          <div className="flex justify-center pt-2 lg:hidden" aria-hidden>
            <div className="w-10 h-1.5 rounded-full bg-rule" />
          </div>
          <div className={cx('flex items-center gap-2 pl-4 pr-2 pt-1 lg:pt-3', hideTitle && 'absolute right-0 top-1 z-10')}>
            <h2 id={titleId} className={cx('flex-1 min-w-0 text-xl font-bold truncate', hideTitle && 'sr-only')}>
              {title}
            </h2>
            <IconButton label="Fermer" tone="ghost" onClick={onClose}>
              <CloseIcon className="w-5 h-5" />
            </IconButton>
          </div>
          {head && <div className="px-4 pb-2 shrink-0">{head}</div>}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
          {footer && (
            <div className="shrink-0 border-t-2 border-rule bg-cream px-4 pt-3 pb-[max(12px,var(--safe-bottom))]">
              {footer}
            </div>
          )}
        </div>
      </div>
    </Portal>
  )
}
