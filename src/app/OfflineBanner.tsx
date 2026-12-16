import { useSyncExternalStore } from 'react'

function subscribe(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

/**
 * Sans réseau, l'app (installée) s'ouvre encore depuis le cache, mais rien ne s'enregistre : on le dit une fois,
 * sous la barre du haut, plutôt que de laisser des actions échouer en silence.
 */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
  if (online) return null
  return (
    <div
      role="status"
      className="shrink-0 bg-gold-pale text-ink border-b-2 border-ink px-4 py-1.5 text-xs font-bold text-center"
    >
      Hors ligne : ce que tu vois peut dater, et tes changements ne seront pas enregistrés.
    </div>
  )
}
