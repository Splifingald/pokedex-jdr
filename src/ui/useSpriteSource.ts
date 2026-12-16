import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  currentHostIndex,
  hostFailed,
  nationalDex,
  onHostChange,
  SPRITE_HOSTS,
  SPRITE_PATIENCE_MS,
  spriteUrl,
} from '@/lib/sprites'

export interface SpriteSubject {
  numero?: string | null
  nom?: string
  image_miniature?: string | null
}

function useHostIndex() {
  return useSyncExternalStore(onHostChange, () => currentHostIndex(), () => 0)
}

/**
 * La source d'un sprite : le sprite animé de Pokédice, puis de Showdown, puis l'image du Pokédex, puis rien.
 * Pour les écrans qui dessinent l'image eux-mêmes (la scène de l'accueil) ; sinon, `<PokemonSprite>`.
 */
export function useSpriteSource(
  pokemon: SpriteSubject | null | undefined,
  { animated = true, shiny = false }: { animated?: boolean; shiny?: boolean } = {},
) {
  const dex = animated ? nationalDex(pokemon?.numero) : null
  const first = useHostIndex()
  // Sources essayées pour CE Pokémon : on avance d'un cran à chaque échec ; tout repart de zéro quand le Pokémon
  // change (comparé pendant le rendu plutôt que dans un effet, pour ne pas afficher un rendu périmé).
  const subject = `${dex}|${pokemon?.image_miniature ?? ''}|${shiny ? 1 : 0}`
  const [try_, setTry] = useState({ subject, step: 0, loaded: false })
  if (try_.subject !== subject) setTry({ subject, step: 0, loaded: false })
  const step = try_.subject === subject ? try_.step : 0
  const loaded = try_.subject === subject && try_.loaded
  const hostIndex = first + step
  const remote = dex !== null && hostIndex < SPRITE_HOSTS.length
  const url = remote ? spriteUrl(dex, SPRITE_HOSTS[hostIndex], shiny) : pokemon?.image_miniature || null

  // Une source qui tarde plus de 4 s compte comme un échec (et envoie tout le monde à la suivante).
  useEffect(() => {
    if (!remote || loaded) return
    const t = window.setTimeout(() => {
      hostFailed(hostIndex)
      setTry((t) => ({ ...t, step: t.step + 1 }))
    }, SPRITE_PATIENCE_MS)
    return () => clearTimeout(t)
  }, [remote, loaded, hostIndex])

  return {
    url,
    remote,
    onLoad: () => setTry((t) => ({ ...t, loaded: true })),
    onError: () => {
      if (remote) hostFailed(hostIndex)
      setTry((t) => ({ ...t, step: t.step + 1, loaded: false }))
    },
  }
}
