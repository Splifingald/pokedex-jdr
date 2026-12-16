import type { ReactNode } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'
import { cx } from './cx'

export interface Rule {
  icon?: ReactNode
  title: string
  text: ReactNode
}

/** Les règles d'une fonctionnalité, ouvertes depuis son bouton INFO. */
export function RulesModal({
  title,
  rules,
  banner,
  children,
  onClose,
}: {
  title: string
  rules?: Rule[]
  banner?: ReactNode
  children?: ReactNode
  onClose: () => void
}) {
  return (
    <Modal
      onClose={onClose}
      title={title}
      banner={banner}
      footer={
        <Button variant="primary" block onClick={onClose} data-autofocus>
          OK
        </Button>
      }
    >
      {rules && (
        <ul className="flex flex-col gap-3">
          {rules.map((r) => (
            <li key={r.title} className="flex gap-3 items-start">
              {r.icon && <span className="shrink-0 mt-0.5">{r.icon}</span>}
              <div className="min-w-0">
                <p className="font-bold text-base leading-tight">{r.title}</p>
                <div className="text-sm text-ink-muted leading-snug">{r.text}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {children}
    </Modal>
  )
}

/** Le bouton INFO, discret, au pied d'une page. */
export function InfoButton({ onClick, label = 'Comment ça marche ?', className }: { onClick: () => void; label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex items-center gap-2 min-h-[44px] px-3 rounded-[var(--radius-pixel)] text-sm font-bold text-xp-blue-ink',
        'bg-[#e3eefa] border-2 border-[#9fc0e6] hover:bg-[#d6e6f8] focus-visible:outline-3 focus-visible:outline-select',
        className,
      )}
    >
      <span
        aria-hidden
        className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#2f5f9e] text-white text-sm leading-none"
      >
        i
      </span>
      {label}
    </button>
  )
}
