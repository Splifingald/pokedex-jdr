import type { Attack, Item, Player, PlayerPokemon, Pokemon, PokemonEvolution } from '@/types'
import { POKEDOLLAR_ITEM_NAME } from '@/types'
import type { usePlayerItems } from '@/hooks/usePlayerItems'
import { usePlayerPokemon } from '@/hooks/usePlayerPokemon'
import { CasinoPopup } from '@/components/CasinoPopup'
import { MiniGamesPopup } from '@/components/MiniGamesPopup'
import { MiningPopup } from '@/components/MiningPopup'
import { PensionPopup } from '@/components/PensionPopup'
import { SafariPopup } from '@/components/SafariPopup'
import { AutoBattlePopup } from '@/components/AutoBattlePopup'
import { PvpPopup } from '@/components/PvpPopup'
import { navigate } from './router'
import type { ActivityId } from './useActivities'


/**
 * Une activité, comme une page (`/activites/<id>`) : elle prend la place du contenu, la barre du haut ramène à
 * l'accueil, le bouton Retour aussi. Ouvrir la fiche d'un Pokémon depuis une activité mène à sa page.
 */
export function ActivityScreen({
  id,
  player,
  players,
  isAdmin,
  roster,
  discoveredPokemon,
  pokemonByName,
  attacksByName,
  itemsByName,
  playerItems,
  evolutionsByPokemonNom,
}: {
  id: ActivityId
  player: Player
  players: Player[]
  isAdmin: boolean
  roster: PlayerPokemon[]
  discoveredPokemon: Set<string>
  pokemonByName: Map<string, Pokemon>
  attacksByName: Map<string, Attack>
  itemsByName: Map<string, Item>
  playerItems: ReturnType<typeof usePlayerItems>
  evolutionsByPokemonNom: Map<string, PokemonEvolution[]>
}) {
  const { updateXp, markEggRevealSeen } = usePlayerPokemon(player.id)
  const close = () => navigate('/')
  const openPokemon = (pid: number) => navigate(`/pokemon/${pid}`)
  const pokedollarImageUrl = itemsByName.get(POKEDOLLAR_ITEM_NAME)?.image_url
  switch (id) {
    case 'casino':
      return <CasinoPopup player={player} playerItems={playerItems} pokedollarImageUrl={pokedollarImageUrl} onClose={close} />
    case 'mini-jeux':
      return (
        <MiniGamesPopup
          player={player}
          playerItems={playerItems}
          roster={roster}
          updateXp={updateXp}
          pokemonByName={pokemonByName}
          evolutionsByPokemonNom={evolutionsByPokemonNom}
          itemsByName={itemsByName}
          pokedollarImageUrl={pokedollarImageUrl}
          onRequestPokemonDetail={openPokemon}
          onClose={close}
        />
      )
    case 'fouille':
      return (
        <MiningPopup
          player={player}
          playerItems={playerItems}
          itemsByName={itemsByName}
          pokedollarImageUrl={pokedollarImageUrl}
          onClose={close}
        />
      )
    case 'pension':
      return (
        <PensionPopup
          player={player}
          roster={roster}
          pokemonByName={pokemonByName}
          itemsByName={itemsByName}
          evolutionsByPokemonNom={evolutionsByPokemonNom}
          onRequestPokemonDetail={openPokemon}
          onMarkEggSeen={markEggRevealSeen}
          onClose={close}
        />
      )
    case 'safari':
      return (
        <SafariPopup
          player={player}
          playerItems={playerItems}
          itemsByName={itemsByName}
          pokedollarImageUrl={pokedollarImageUrl}
          onRequestPokemonDetail={openPokemon}
          onClose={close}
        />
      )
    case 'combat':
      return (
        <AutoBattlePopup
          player={player}
          players={players}
          playerItems={playerItems}
          roster={roster}
          pokemonByName={pokemonByName}
          discoveredPokemon={discoveredPokemon}
          attacksByName={attacksByName}
          itemsByName={itemsByName}
          evolutionsByPokemonNom={evolutionsByPokemonNom}
          pokedollarImageUrl={pokedollarImageUrl}
          onRequestPokemonDetail={openPokemon}
          onClose={close}
          isAdmin={isAdmin}
        />
      )
    case 'pvp':
      return (
        <PvpPopup
          player={player}
          players={players}
          roster={roster}
          pokemonByName={pokemonByName}
          attacksByName={attacksByName}
          isAdmin={isAdmin}
          onClose={close}
        />
      )
  }
}
