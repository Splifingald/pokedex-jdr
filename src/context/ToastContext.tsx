import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { CloseIcon } from '../components/icons/CloseIcon'

export type ToastTone = 'info' | 'success' | 'error'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

interface ToastContextValue {
  /** Un mot sur ce qui vient de se passer. Une erreur reste jusqu'à ce qu'on la ferme. */
  showToast: (message: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

let nextId = 0
/** Assez longtemps pour lire : 4 s au moins, 1,2 s + 70 ms par caractère au-delà. */
const toastMs = (message: string) => Math.max(4000, 1200 + 70 * message.length)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const arm = useCallback(
    (t: ToastItem) => {
      if (t.tone === 'error') return
      timers.current.set(t.id, window.setTimeout(() => dismiss(t.id), toastMs(t.message)))
    },
    [dismiss],
  )

  const showToast = useCallback(
    (message: string, tone: ToastTone = /erreur|impossible|échec/i.test(message) ? 'error' : 'info') => {
      const t = { id: nextId++, message, tone }
      setToasts((prev) => [...prev.slice(-3), t])
      arm(t)
    },
    [arm],
  )

  // Le compte à rebours attend tant que le doigt, la souris ou le focus est sur le toast.
  const hold = (id: number) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }
  const release = (t: ToastItem) => arm(t)

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        data-stay-live
        aria-live="polite"
        className="fixed left-1/2 -translate-x-1/2 z-[var(--z-toast)] flex flex-col gap-2 items-center w-[min(92vw,420px)] pointer-events-none top-[calc(var(--safe-top)+64px)] md:top-auto md:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            onPointerEnter={() => hold(t.id)}
            onPointerLeave={() => release(t)}
            onFocus={() => hold(t.id)}
            onBlur={() => release(t)}
            onClick={() => t.tone !== 'error' && dismiss(t.id)}
            className={`pointer-events-auto w-full flex items-center gap-2 pl-4 pr-1 min-h-[48px] rounded-[var(--radius-pixel)] border-2 shadow-[var(--shadow-pixel)] text-sm font-bold animate-[toast-in_0.18s_ease-out] ${
              t.tone === 'error'
                ? 'bg-[#f6d0d0] border-hp-red text-hp-red-ink'
                : t.tone === 'success'
                  ? 'bg-[#d6f0dc] border-hp-green text-grass-ink'
                  : 'bg-cream border-ink text-ink'
            }`}
          >
            <span className="flex-1 py-2">{t.message}</span>
            {t.tone === 'error' ? (
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => dismiss(t.id)}
                className="w-[44px] h-[44px] flex items-center justify-center shrink-0"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            ) : (
              <span className="w-3" />
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast doit être utilisé dans un ToastProvider')
  return ctx
}
