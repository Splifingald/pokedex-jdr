import table from '@/data/sprites.json'

/**
 * Sprites animés : les mêmes que Pokédice. Pokédice garde une copie des sprites de Pokémon Showdown sur Cloudflare
 * (son docs/45) ; on la lit en premier, puis Showdown lui-même, puis l'image du Pokédex (`image_miniature`).
 * La table (src/data/sprites.json, tirée de Pokédice) donne, par numéro national : l'id Showdown, ce qui existe pour
 * la vue de face et de face chromatique (`a` animé, `g` fixe, `-` rien) et la case de l'icône de menu dans l'atlas.
 */
type Entry = [id: string, front: string, frontShiny: string, icon: number]
const TABLE = table as unknown as Record<string, Entry | undefined>

export const SHOWDOWN_HOST = 'https://play.pokemonshowdown.com'
const DEFAULT_COPY = 'https://pokedice-sprites.pages.dev'
const env = (import.meta.env ?? {}) as Record<string, string | undefined>
const copy = (env.VITE_SPRITES_HOST ?? DEFAULT_COPY).trim().replace(/\/+$/, '')

/** Les sources, dans l'ordre : la copie de Pokédice, puis Showdown. */
export const SPRITE_HOSTS: readonly string[] = copy && copy !== SHOWDOWN_HOST ? [copy, SHOWDOWN_HOST] : [SHOWDOWN_HOST]

/** Le numéro national d'un Pokémon du Pokédex (« 025 », « #25 », « 25 »), ou null pour une création du MJ. */
export function nationalDex(numero: string | null | undefined): number | null {
  if (!numero) return null
  const m = String(numero).trim().match(/^#?0*(\d{1,4})$/)
  if (!m) return null
  const n = Number(m[1])
  return n >= 1 && n <= 1025 && TABLE[n] ? n : null
}

/** L'adresse du sprite de face sur une source donnée, ou null si Showdown n'en a pas. */
export function spriteUrl(dex: number, host: string, shiny = false): string | null {
  const e = TABLE[dex]
  if (!e) return null
  const kind = shiny && e[2] !== '-' ? e[2] : e[1]
  const dir = shiny && e[2] !== '-' ? '-shiny' : ''
  if (kind === 'a') return `${host}/sprites/gen5ani${dir}/${e[0]}.gif`
  if (kind === 'g') return `${host}/sprites/gen5${dir}/${e[0]}.png`
  return null
}

/** La case de l'icône de menu dans l'atlas (src/assets/pokemon-icons.png), ou null. */
export function iconIndex(dex: number): number | null {
  return TABLE[dex]?.[3] ?? null
}
/** L'atlas : icônes de menu Showdown de 40×30, 12 par ligne. */
export const ICON_W = 40
export const ICON_H = 30
export const ICON_COLS = 12

// ── Repli quand la copie ne répond pas ────────────────────────────────────────────────────────────────────────
// Un échec (ou un sprite encore en chargement après 4 s) envoie tout le monde à la source suivante pendant
// 10 minutes, pour ne pas payer l'attente sur chaque image.
const PENALTY_MS = 10 * 60 * 1000
export const SPRITE_PATIENCE_MS = 4000
let firstHost = 0
let penaltyUntil = 0
const listeners = new Set<() => void>()

/** L'indice de la première source à essayer maintenant. */
export function currentHostIndex(now = Date.now()): number {
  if (firstHost > 0 && now > penaltyUntil) firstHost = 0
  return firstHost
}

/** Une source a échoué : on passe à la suivante pour un moment. */
export function hostFailed(index: number, now = Date.now()) {
  if (index < firstHost || index >= SPRITE_HOSTS.length - 1) return
  firstHost = index + 1
  penaltyUntil = now + PENALTY_MS
  listeners.forEach((l) => l())
}

export function onHostChange(l: () => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}

/** Pour les tests. */
export function resetSpriteHosts() {
  firstHost = 0
  penaltyUntil = 0
}
