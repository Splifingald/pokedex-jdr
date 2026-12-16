import { useSyncExternalStore } from 'react'

/**
 * Combien l'app anime (docs/UI-GUIDELINES.md §8). `calm` : le système demande moins d'animations, ou le joueur l'a
 * choisi dans ses réglages. Posé sur <html data-motion> pour que le CSS suive, et lisible par les composants qui
 * animent en JS (l'équipe qui se promène sur l'accueil).
 */
export type MotionLevel = 'full' | 'calm'
export type MotionPref = 'auto' | 'full' | 'calm'

const KEY = 'motionPref'
const listeners = new Set<() => void>()
const media = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined

export function motionPref(): MotionPref {
  const v = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
  return v === 'full' || v === 'calm' ? v : 'auto'
}

export function motionLevel(): MotionLevel {
  const p = motionPref()
  if (p !== 'auto') return p
  return media?.matches ? 'calm' : 'full'
}

function apply() {
  if (typeof document !== 'undefined') document.documentElement.dataset.motion = motionLevel()
  listeners.forEach((l) => l())
}

export function setMotionPref(p: MotionPref) {
  if (p === 'auto') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, p)
  apply()
}

export function initMotion() {
  media?.addEventListener?.('change', apply)
  apply()
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}

export function useMotion(): MotionLevel {
  return useSyncExternalStore(subscribe, motionLevel, () => 'full')
}

export function useMotionPref(): MotionPref {
  return useSyncExternalStore(subscribe, motionPref, () => 'auto')
}
