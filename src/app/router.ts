import { useSyncExternalStore, type MouseEvent } from 'react'

/**
 * Un routeur minimal sur l'API History : chaque endroit de l'app a une adresse (docs/UI-GUIDELINES.md §6), le bouton
 * Retour revient en arrière, un lien se partage. Les dialogues posent leurs propres entrées d'historique à la même
 * adresse (ui/dialogStack.ts) : un retour qui ne change pas l'adresse ne change pas la page.
 */
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
let guard: ((go: () => void) => void) | null = null

if (typeof window !== 'undefined') window.addEventListener('popstate', emit)

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

export const currentPath = () => (typeof location === 'undefined' ? '/' : location.pathname.replace(/\/+$/, '') || '/')

export function usePath(): string {
  return useSyncExternalStore(subscribe, currentPath, () => '/')
}

/** Une garde (modifications non enregistrées) peut retenir une navigation et la relancer plus tard. */
export function setNavigationGuard(g: ((go: () => void) => void) | null) {
  guard = g
}

export function navigate(path: string, { replace = false, force = false } = {}) {
  const go = () => {
    if (path === currentPath() && !replace) return
    // `inApp` : cette entrée a été posée par l'app, un retour reste donc dans l'app (voir goBack).
    if (replace) history.replaceState({ inApp: (history.state as { inApp?: boolean } | null)?.inApp }, '', path)
    else history.pushState({ inApp: true }, '', path)
    emit()
    window.scrollTo?.(0, 0)
  }
  if (guard && !force) guard(go)
  else go()
}

/** Revenir en arrière si on vient de l'app, sinon aller à `fallback` (un lien ouvert directement). */
export function goBack(fallback = '/') {
  if ((history.state as { inApp?: boolean } | null)?.inApp) history.back()
  else navigate(fallback, { replace: true })
}

/** Les segments de l'adresse : `/pokedex/025` → `['pokedex', '025']`. */
export const segments = (path: string) => path.split('/').filter(Boolean).map(decodeURIComponent)

/** Pour un `<a href>` : navigation dans l'app au clic simple, comportement du navigateur sinon (nouvel onglet…). */
export function linkClick(path: string) {
  return (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(path)
  }
}
