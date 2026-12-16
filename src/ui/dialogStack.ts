/**
 * La pile des dialogues ouverts (Sheet, Modal). Le dialogue du dessus seul reçoit Échap, garde le focus et rend
 * le reste de la page inerte ; le bouton Retour du téléphone le ferme au lieu de quitter l'app.
 */
interface Entry {
  id: number
  el: HTMLElement
  close: () => void
  /** Ouvert par l'adresse (`/pokedex/025`) : c'est le routeur qui le ferme au Retour, pas la pile. */
  routed: boolean
}

const stack: Entry[] = []
let nextId = 1
/** Retours que nous déclenchons nous-mêmes (fermeture par l'interface) : le popstate correspondant est ignoré. */
let ownPops = 0

const isOurState = (id: number) => (history.state as { dialog?: number } | null)?.dialog === id

function syncInert() {
  const top = stack.at(-1)
  for (const child of Array.from(document.body.children) as HTMLElement[]) {
    if (child.tagName === 'SCRIPT') continue
    const live = !top || child === top.el || child.dataset.stayLive !== undefined
    if (live) child.removeAttribute('inert')
    else child.setAttribute('inert', '')
  }
}

function onPopState() {
  if (ownPops > 0) {
    ownPops--
    return
  }
  const top = stack.at(-1)
  if (top && !top.routed && !isOurState(top.id)) top.close()
}

function onKeyDown(e: KeyboardEvent) {
  const top = stack.at(-1)
  if (!top) return
  if (e.key === 'Escape') {
    e.stopPropagation()
    top.close()
    return
  }
  if (e.key !== 'Tab') return
  const focusables = Array.from(
    top.el.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((n) => n.offsetParent !== null || n === document.activeElement)
  if (focusables.length === 0) {
    e.preventDefault()
    return
  }
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (e.shiftKey && (document.activeElement === first || !top.el.contains(document.activeElement))) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

let listening = false
function listen() {
  if (listening) return
  listening = true
  window.addEventListener('popstate', onPopState)
  document.addEventListener('keydown', onKeyDown, true)
}

/** Ouvre un dialogue ; renvoie de quoi le retirer de la pile (sans rappeler `close`). */
export function pushDialog(el: HTMLElement, close: () => void, { routed = false } = {}): () => void {
  listen()
  const id = nextId++
  const opener = document.activeElement as HTMLElement | null
  if (routed) {
    stack.push({ id, el, close, routed })
    syncInert()
    return () => {
      const i = stack.findIndex((s) => s.id === id)
      if (i >= 0) stack.splice(i, 1)
      syncInert()
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true })
    }
  }
  // Une entrée laissée par un dialogue qui vient de se fermer (ou par le double montage de StrictMode) est
  // réutilisée plutôt qu'empilée : l'historique garde une entrée par dialogue réellement ouvert.
  const cur = (history.state as { dialog?: number } | null)?.dialog
  const dangling = cur !== undefined && !stack.some((s) => s.id === cur)
  stack.push({ id, el, close, routed })
  if (dangling) history.replaceState({ ...(history.state ?? {}), dialog: id }, '')
  else history.pushState({ ...(history.state ?? {}), dialog: id }, '')
  syncInert()
  return () => {
    const i = stack.findIndex((s) => s.id === id)
    if (i >= 0) stack.splice(i, 1)
    // Fermé par l'interface : on retire l'entrée d'historique qu'on avait posée, si elle est encore au sommet
    // (une navigation depuis le dialogue l'a peut-être déjà recouverte : on la laisse alors).
    // Différé : un dialogue qui s'ouvre aussitôt (ou le remontage de StrictMode) reprend l'entrée à son compte.
    setTimeout(() => {
      if (isOurState(id) && !stack.some((s) => s.id === id)) {
        ownPops++
        history.back()
      }
    }, 0)
    syncInert()
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true })
  }
}

export const dialogDepth = () => stack.length
