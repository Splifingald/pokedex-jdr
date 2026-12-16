import { useId, type InputHTMLAttributes } from 'react'
import { CloseIcon } from '@/components/icons/CloseIcon'
import { cx } from './cx'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: string
  onChange: (v: string) => void
  /** Lu par les lecteurs d'écran (le placeholder ne suffit pas). */
  label: string
}

/** Chercher dans une liste. Le filtrage ignore la casse et les accents (`normalizeSearch`). */
export function SearchField({ value, onChange, label, className, placeholder, ...rest }: Props) {
  const id = useId()
  return (
    <div className={cx('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <svg aria-hidden viewBox="0 0 16 16" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" fill="currentColor">
        <path d="M6 1h4v1h2v2h1v4h-1v2h-2v1H6v-1H4V8H3V4h1V2h2V1Zm0 2v1H5v4h1v1h4V8h1V4h-1V3H6Zm6 8h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h1v-1Z" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        autoComplete="off"
        className="w-full min-h-[44px] pl-9 pr-10 rounded-[var(--radius-pixel)] bg-white/70 border-2 border-ink text-ink text-base placeholder:text-ink-muted-2 shadow-[inset_0_2px_0_rgba(0,0,0,0.08)] focus:outline-3 focus:outline-select focus:outline-offset-1 [&::-webkit-search-cancel-button]:hidden"
        {...rest}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Effacer la recherche"
          className="absolute right-0 top-0 w-[44px] h-[44px] flex items-center justify-center text-ink-muted hover:text-ink"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}
