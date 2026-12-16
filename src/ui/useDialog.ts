import { useEffect, useRef } from 'react'
import { pushDialog } from './dialogStack'

/**
 * Branche un dialogue sur la pile : focus à l'intérieur (sur `[data-autofocus]` sinon le conteneur), Tab qui reste
 * dedans, page derrière inerte, Échap et Retour qui ferment, focus rendu à ce qui l'a ouvert. `routed` : le dialogue
 * a sa propre adresse, le Retour change de page et le démonte, la pile ne pose donc pas d'entrée d'historique.
 */
export function useDialog<T extends HTMLElement>(onClose: () => void, { routed = false } = {}) {
  const ref = useRef<T>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Le conteneur porté sur <body> est le parent direct de l'élément : c'est lui qu'on garde vivant.
    const host = (el.closest('[data-dialog-host]') as HTMLElement | null) ?? el
    const pop = pushDialog(host, () => closeRef.current(), { routed })
    const target = el.querySelector<HTMLElement>('[data-autofocus]') ?? el
    target.focus({ preventScroll: true })
    return pop
  }, [routed])
  return ref
}
