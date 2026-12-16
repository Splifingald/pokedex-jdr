import { useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Porte un dialogue sur <body>, dans son propre conteneur (pour rendre inerte ce qui est dessous). Attaché en effet
 * de mise en page : il est en place avant que `useDialog` (effet passif) ne déplace le focus.
 */
export function Portal({ children }: { children: ReactNode }) {
  const [host] = useState(() => {
    const el = document.createElement('div')
    el.dataset.dialogHost = ''
    return el
  })
  useLayoutEffect(() => {
    document.body.appendChild(host)
    return () => host.remove()
  }, [host])
  return createPortal(children, host)
}
