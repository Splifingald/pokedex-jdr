import { createContext, useContext, type ReactNode } from 'react'

export interface ConfirmOptions {
  title: string
  message?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** Une action qui retire ou détruit : le bouton de confirmation est rouge pâle. */
  danger?: boolean
}

export type Ask = (o: ConfirmOptions) => Promise<boolean>
export const ConfirmContext = createContext<Ask | null>(null)

/** Remplace `window.confirm` par un dialogue de l'app (fourni par ConfirmProvider). */
export function useConfirm(): Ask {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm doit être utilisé dans un ConfirmProvider')
  return ctx
}
