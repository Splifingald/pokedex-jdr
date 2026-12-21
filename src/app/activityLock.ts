import { useEffect, useSyncExternalStore } from 'react'
import { setNavigationLock } from './router'

/**
 * Une partie en cours (une machine à sous qui tourne, un combat, un lancer de pièce…) ne se quitte pas : l'ancien
 * popup cachait sa croix pendant ces vues. Devenue une page, l'activité le dit ici, et la coquille cache la flèche
 * retour, les liens de la barre du haut et la barre d'onglets ; le bouton Retour du téléphone reste sur la page.
 */
let locks = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

/** À appeler dans une activité : `locked` vrai tant que la partie ne doit pas être quittée. */
export function useActivityLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    locks++
    if (locks === 1) {
      setNavigationLock(true)
      emit()
    }
    return () => {
      locks--
      if (locks === 0) {
        setNavigationLock(false)
        emit()
      }
    }
  }, [locked])
}

/** Pour la coquille : une partie est-elle en cours ? */
export function useIsActivityLocked(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => locks > 0,
    () => false,
  )
}
