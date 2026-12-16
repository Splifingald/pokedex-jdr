import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ConfirmContext, type Ask, type ConfirmOptions } from './confirmContext'
import { Button } from './Button'
import { Modal } from './Modal'


/** Fournit `useConfirm()`, qui remplace `window.confirm` par un dialogue de l'app. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<(v: boolean) => void>(undefined)
  const ask = useCallback<Ask>(
    (o) =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve
        setOpen(o)
      }),
    [],
  )
  const answer = (v: boolean) => {
    resolver.current?.(v)
    resolver.current = undefined
    setOpen(null)
  }
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {open && (
        <ConfirmDialog {...open} onConfirm={() => answer(true)} onCancel={() => answer(false)} />
      )}
    </ConfirmContext.Provider>
  )
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  danger,
  onConfirm,
  onCancel,
}: ConfirmOptions & { onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-2 w-full">
          <Button onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} data-autofocus>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      {message && <div className="text-base text-ink-muted">{message}</div>}
    </Modal>
  )
}
