import type { Pokemon } from '@/types'
import { PokemonSprite, Portal } from '@/ui'

/** Un nouveau Pokémon découvert : un court moment de fête avant d'ouvrir sa fiche. Annoncé aux lecteurs d'écran. */
export function DiscoveryCelebration({ pokemon }: { pokemon: Pokemon }) {
  return (
    <Portal>
      <div
        role="status"
        aria-live="assertive"
        className="fixed inset-0 z-[var(--z-moment)] bg-[rgba(255,215,94,0.25)] flex items-center justify-center pointer-events-none"
      >
        <div className="bg-cream border-[3px] border-ink rounded-[var(--radius-pixel)] shadow-[var(--shadow-pixel-lg)] px-8 py-5 text-center text-ink animate-[celebrate-pop_0.4s_ease-out]">
          <div aria-hidden className="text-3xl leading-none mb-1 text-gold [text-shadow:2px_2px_0_#201c14]">
            ✦
          </div>
          <PokemonSprite pokemon={pokemon} size={112} className="mx-auto" />
          <div className="text-base">Nouveau Pokémon découvert !</div>
          <div className="text-2xl font-bold">{pokemon.nom}</div>
        </div>
      </div>
    </Portal>
  )
}
