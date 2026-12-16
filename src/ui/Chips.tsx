import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from './cx'

export interface ChipOption<T extends string> {
  value: T
  label: ReactNode
  count?: number
  icon?: ReactNode
}

/** Une étiquette courte. */
export function Tag({ tone = 'plain', children, className }: { tone?: 'plain' | 'gold' | 'green' | 'red' | 'blue' | 'dark' | 'gm'; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md border-2 text-xs font-bold leading-none whitespace-nowrap',
        tone === 'plain' && 'bg-cream-secondary border-ink text-ink',
        tone === 'gold' && 'bg-gold border-ink text-ink',
        tone === 'green' && 'bg-[#bfe8cc] border-hp-green text-grass-ink',
        tone === 'red' && 'bg-[#f6d0d0] border-hp-red text-hp-red-ink',
        tone === 'blue' && 'bg-[#dbe8fb] border-select text-xp-blue-ink',
        tone === 'dark' && 'bg-night-2 border-ink text-cream',
        tone === 'gm' && 'bg-gold-pale border-gm text-ink',
        className,
      )}
    >
      {children}
    </span>
  )
}

function useArrowKeys(count: number, index: number, pick: (i: number) => void) {
  return (e: KeyboardEvent) => {
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? (index + 1) % count
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? (index - 1 + count) % count
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? count - 1
              : -1
    if (next < 0) return
    e.preventDefault()
    pick(next)
  }
}

/** Filtrer une liste : un groupe radio de puces, avec compteurs, qui défile de côté s'il manque de place. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: ChipOption<T>[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  const onKey = useArrowKeys(options.length, index, (i) => {
    onChange(options[i].value)
    refs.current[i]?.focus()
  })
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      className={cx('flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 py-1', className)}
    >
      {options.map((o, i) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cx(
              'shrink-0 inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full border-2 border-ink text-sm font-bold transition-colors',
              'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-select',
              on ? 'bg-ink text-cream' : 'bg-cream-secondary text-ink hover:bg-cream-button',
            )}
          >
            {o.icon}
            {o.label}
            {o.count !== undefined && (
              <span className={cx('tabular-nums text-xs', on ? 'text-cream/80' : 'text-ink-muted')}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Deux à quatre vues d'une même chose (onglets). */
export function Seg<T extends string>({
  options,
  value,
  onChange,
  label,
  tabs,
  className,
  dark,
}: {
  options: ChipOption<T>[]
  value: T
  onChange: (v: T) => void
  label: string
  /** De vrais onglets (`role=tablist`) plutôt qu'un groupe radio. */
  tabs?: boolean
  className?: string
  dark?: boolean
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  const onKey = useArrowKeys(options.length, index, (i) => {
    onChange(options[i].value)
    refs.current[i]?.focus()
  })
  return (
    <div
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      onKeyDown={onKey}
      className={cx(
        'flex p-1 gap-1 rounded-[var(--radius-pixel)] border-2 border-ink',
        dark ? 'bg-night-2' : 'bg-cream-secondary',
        className,
      )}
    >
      {options.map((o, i) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role={tabs ? 'tab' : 'radio'}
            aria-selected={tabs ? on : undefined}
            aria-checked={tabs ? undefined : on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cx(
              'flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2 rounded-md text-sm font-bold transition-colors',
              'focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-select',
              on
                ? dark
                  ? 'bg-cream text-ink shadow-[var(--shadow-pixel-sm)]'
                  : 'bg-ink text-cream'
                : dark
                  ? 'text-cream/80 hover:text-cream'
                  : 'text-ink hover:bg-black/5',
            )}
          >
            {o.icon}
            <span className="truncate">{o.label}</span>
            {o.count !== undefined && <span className="tabular-nums text-xs opacity-80">{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
