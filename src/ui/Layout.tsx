import type { ReactNode } from 'react'
import { cx } from './cx'

/** L'en-tête d'une section de page : icône, titre, un compteur ou une action à droite. */
export function PageHead({ icon, title, aside, as: Tag = 'h2', className }: { icon?: ReactNode; title: ReactNode; aside?: ReactNode; as?: 'h1' | 'h2' | 'h3'; className?: string }) {
  return (
    <div className={cx('flex items-center gap-2 min-w-0', className)}>
      {icon && <span className="shrink-0">{icon}</span>}
      <Tag className="flex-1 min-w-0 text-xl font-bold leading-tight truncate">{title}</Tag>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
  )
}

/**
 * Les actions qui terminent un écran : épinglées en bas au téléphone (au-dessus de la barre d'onglets), au pied de
 * la colonne sur PC. Laisse de la place sous la page (`pb-dock` sur le conteneur qui défile).
 */
export function BottomDock({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        'sticky bottom-0 z-[var(--z-dock)] -mx-4 px-4 pt-3 pb-3 bg-gradient-to-t from-app-bg via-app-bg/95 to-transparent',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Une liste vide : une icône, une phrase, une action éventuelle. */
export function EmptyState({ icon, title, children, action, tone = 'cream' }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; action?: ReactNode; tone?: 'cream' | 'dark' }) {
  return (
    <div
      className={cx(
        'flex flex-col items-center text-center gap-2 py-8 px-4',
        tone === 'dark' ? 'text-cream' : 'text-ink',
      )}
    >
      {icon && <div className="opacity-80 mb-1">{icon}</div>}
      <p className="text-lg font-bold leading-tight">{title}</p>
      {children && <div className={cx('text-sm max-w-xs', tone === 'dark' ? 'text-cream/75' : 'text-ink-muted')}>{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Un contenu qui charge (à la place de « Chargement… »). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('rounded-md bg-current opacity-10 motion-safe:animate-pulse', className)} />
}

/** Un message de chargement lisible par les lecteurs d'écran, avec des blocs en attente. */
export function LoadingBlock({ rows = 3, tone = 'cream' }: { rows?: number; tone?: 'cream' | 'dark' }) {
  return (
    <div role="status" className={cx('flex flex-col gap-3 py-2', tone === 'dark' ? 'text-cream' : 'text-ink')}>
      <span className="sr-only">Chargement…</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cx('h-14', i % 2 ? 'w-5/6' : 'w-full')} />
      ))}
    </div>
  )
}
