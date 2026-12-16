import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'

interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode
  /** À droite du titre : un compteur, une action. */
  aside?: ReactNode
  tone?: 'cream' | 'card' | 'gm' | 'done'
  as?: 'section' | 'div' | 'article'
  pad?: boolean
}

const TONE = {
  cream: 'bg-cream border-[3px] border-ink shadow-[var(--shadow-pixel)]',
  card: 'bg-cream-secondary border-2 border-ink shadow-[var(--shadow-pixel-sm)]',
  gm: 'bg-cream border-[3px] border-gm shadow-[var(--shadow-pixel)]',
  done: 'bg-[#e2f5e6] border-[3px] border-hp-green shadow-[var(--shadow-pixel)]',
}

/** Un bloc de contenu crème. */
export function Panel({ title, aside, tone = 'cream', as: Tag = 'section', pad = true, className, children, ...rest }: PanelProps) {
  return (
    <Tag className={cx('text-ink rounded-[var(--radius-pixel)]', TONE[tone], pad && 'p-4', className)} {...rest}>
      {(title || aside) && (
        <div className="flex items-center justify-between gap-3 mb-3">
          {title && (
            <h2 className={cx('text-lg font-bold leading-tight min-w-0', tone === 'gm' && 'text-gm-ink')}>{title}</h2>
          )}
          {aside}
        </div>
      )}
      {children}
    </Tag>
  )
}
