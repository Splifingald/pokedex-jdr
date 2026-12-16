import { useState, useMemo } from 'react'
import type { Player, Pokemon, Attack, PlayerPokemon, Item, PokemonEvolution } from '../types'
import { ownedPokemonName } from '../types'
import { usePlayerPokemon } from '../hooks/usePlayerPokemon'
import type { usePlayerItems } from '../hooks/usePlayerItems'
import { useAdminParameters } from '../hooks/useAdminParameters'
import { useGiftLootboxes } from '../hooks/useGiftLootboxes'
import { useToast } from '../context/ToastContext'
import { peekHp, restoreVitals } from '../lib/pokemonVitals'
import { logHistoryEvent } from '../lib/historyLog'
import { getMaxHp } from '../lib/maxHp'
import { maybeResetGiftTimerOnEntry } from '../lib/gifting'
import { goBack, navigate } from '@/app/router'
import { Button, EmptyState, FilterChips, LoadingBlock, PageHead, useConfirm } from '@/ui'
import { PokemonOwnedCard } from './PokemonOwnedCard'
import { PokemonSearchInput } from './PokemonSearchInput'
import { PokemonDetailSheet } from './PokemonDetailSheet'
import { PixelIcon } from './icons/PixelIcon'
import { STAT_ICON } from '../lib/icons'

type SortKey = 'numero' | 'type' | 'alpha'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'numero', label: 'N°' },
  { value: 'type', label: 'Type' },
  { value: 'alpha', label: 'A-Z' },
]

const GRID_COLS = 'repeat(auto-fill, minmax(max(150px, 11.5%), 1fr))'

interface Props {
  player: Player
  pokemonList: Pokemon[]
  discovered: Set<string>
  isAdmin: boolean
  pokemonByName: Map<string, Pokemon>
  attacksByName: Map<string, Attack>
  itemsByName: Map<string, Item>
  playerItems: ReturnType<typeof usePlayerItems>
  evolutionsByPokemonNom: Map<string, PokemonEvolution[]>
  /**
   * La fiche ouverte vient de l'adresse (`/pokemon/12`) : le bouton retour du téléphone la ferme. Sans cette prop
   * (l'équipe d'un joueur vue depuis l'espace MJ), la fiche reste un état local.
   */
  openId?: number | null
}

export function TeamTab({ player, pokemonList, discovered, isAdmin, pokemonByName, attacksByName, itemsByName, playerItems, evolutionsByPokemonNom, openId }: Props) {
  const { roster, loading, addOwnedPokemon, updateXp, updateNickname, evolvePokemon, toggleInTeam, setNextGiftAt, addMove, removeMove, deleteOwnedPokemon } = usePlayerPokemon(player.id)
  const { parameters } = useAdminParameters()
  const { lootboxes, speciesAssignments } = useGiftLootboxes()
  const { showToast } = useToast()
  const confirm = useConfirm()

  const [sortKey, setSortKey] = useState<SortKey>('numero')
  const routed = openId !== undefined
  const [localId, setLocalId] = useState<number | null>(null)
  const shownId = routed ? openId : localId
  const openCard = (id: number) => (routed ? navigate(`/pokemon/${id}`) : setLocalId(id))
  const closeCard = (afterDelete = false) => {
    if (!routed) setLocalId(null)
    else if (afterDelete) navigate('/pokemon', { replace: true })
    else goBack('/pokemon')
  }

  const addableOptions = useMemo(
    () => pokemonList.filter((p) => isAdmin || discovered.has(p.nom)),
    [pokemonList, isAdmin, discovered]
  )

  const team = roster.filter((r) => r.in_team)
  const teamFull = player.is_npc ? false : team.length >= parameters.max_team_size

  // Roster unifié (équipe + PC) trié — les PNJ n'ont pas de PC
  const sortedRoster = useMemo(() => {
    const list = player.is_npc ? roster.filter((r) => r.in_team) : [...roster]
    const numeroOf = (pp: PlayerPokemon) => pp.pokemon_numero ?? pokemonByName.get(pp.pokemon_nom)?.numero ?? ''
    const byNumero = (a: PlayerPokemon, b: PlayerPokemon) =>
      numeroOf(a).localeCompare(numeroOf(b), undefined, { numeric: true })
    if (sortKey === 'type') {
      list.sort((a, b) => {
        const ta = pokemonByName.get(a.pokemon_nom)?.type ?? ''
        const tb = pokemonByName.get(b.pokemon_nom)?.type ?? ''
        return ta.localeCompare(tb) || byNumero(a, b)
      })
    } else if (sortKey === 'alpha') {
      list.sort((a, b) => ownedPokemonName(a).localeCompare(ownedPokemonName(b), 'fr'))
    } else {
      list.sort(byNumero)
    }
    return list
  }, [roster, sortKey, player.is_npc, pokemonByName])

  const selected = shownId !== null ? roster.find((r) => r.id === shownId) ?? null : null

  // Trois rayons, dans l'ordre où le joueur s'en sert : l'équipe, la pension, le PC
  const inTeam = sortedRoster.filter((pp) => pp.in_team)
  const inDaycare = sortedRoster.filter((pp) => !pp.in_team && pp.in_daycare)
  const inPc = sortedRoster.filter((pp) => !pp.in_team && !pp.in_daycare)

  const handleAddOwned = async (p: Pokemon) => {
    const inTeam = !teamFull
    const created = await addOwnedPokemon(p.nom, p.numero, inTeam)
    if (created) {
      void logHistoryEvent('team', 'pokemon_new', player.id, {
        pokemon_nom: p.nom,
        player_pokemon_id: created.id,
        nickname: null,
        destination: inTeam ? 'team' : 'pc',
      })
      await maybeResetGiftTimerOnEntry({
        giftingEnabled: parameters.feature_gifting_enabled,
        isNpc: player.is_npc,
        wasInTeam: false,
        willBeInTeam: inTeam,
        pokemonNom: p.nom,
        playerPokemonId: created.id,
        lootboxes,
        speciesAssignments,
        setNextGiftAt,
      })
    }
    showToast(`${p.nom} ajouté ${inTeam ? "à l'équipe" : 'au PC'} !`)
  }

  const handleToggleInTeam = async (id: number, inTeam: boolean) => {
    const pp = roster.find((r) => r.id === id)
    await toggleInTeam(id, inTeam)
    if (pp) {
      void logHistoryEvent('team', 'pokemon_move', player.id, {
        pokemon_nom: pp.pokemon_nom,
        player_pokemon_id: pp.id,
        nickname: pp.nickname,
        destination: inTeam ? 'team' : 'pc',
      })
      await maybeResetGiftTimerOnEntry({
        giftingEnabled: parameters.feature_gifting_enabled,
        isNpc: player.is_npc,
        wasInTeam: pp.in_team,
        willBeInTeam: inTeam,
        pokemonNom: pp.pokemon_nom,
        playerPokemonId: id,
        lootboxes,
        speciesAssignments,
        setNextGiftAt,
      })
    }
    showToast(`${pp ? ownedPokemonName(pp) : 'Pokémon'} ${inTeam ? "ajouté à l'équipe" : 'mis au PC'} !`)
  }

  const handleDeleteOwned = async (id: number) => {
    const pp = roster.find((r) => r.id === id)
    await deleteOwnedPokemon(id)
    closeCard(true)
    showToast(`${pp ? ownedPokemonName(pp) : 'Pokémon'} supprimé.`)
  }

  const handleDeleteAll = async () => {
    const yes = await confirm({
      title: `Supprimer les ${roster.length} Pokémon de ${player.name} ?`,
      message: "L'équipe, le PC et la pension seront vidés. Cette action ne s'annule pas.",
      confirmLabel: 'Tout supprimer',
      danger: true,
    })
    if (!yes) return
    for (const pp of roster) {
      await deleteOwnedPokemon(pp.id)
    }
    showToast('Équipe entièrement supprimée.')
  }

  const renderGroup = (title: string, list: PlayerPokemon[], aside?: string) =>
    list.length > 0 && (
      <section className="mb-5" aria-label={title}>
        <PageHead title={title} as="h2" aside={aside && <span className="text-xs text-cream-secondary">{aside}</span>} />
        <ul className="grid gap-2.5 mt-2" style={{ gridTemplateColumns: GRID_COLS }}>
          {list.map((pp) => (
            <li key={pp.id}>
              <PokemonOwnedCard
                playerPokemon={pp}
                pokemon={pokemonByName.get(pp.pokemon_nom)}
                variant="grid"
                showPcBadge={false}
                showDaycareBadge={false}
                onClick={() => openCard(pp.id)}
              />
            </li>
          ))}
        </ul>
      </section>
    )

  const handleRestoreAll = () => {
    // Un seul passage : restoreVitals met à jour l'affichage tout de suite et
    // groupe les écritures (voir lib/pokemonVitals.ts).
    const entries = sortedRoster.map((pp) => ({ id: pp.id, maxHp: getMaxHp(pp, pokemonByName.get(pp.pokemon_nom)) }))
    const koBefore = new Set(
      sortedRoster.filter((pp, i) => peekHp(pp, entries[i].maxHp) <= 0).map((pp) => pp.id)
    )
    restoreVitals(entries)
    sortedRoster.forEach((pp) => {
      if (koBefore.has(pp.id)) {
        void logHistoryEvent('combat', 'ko', player.id, {
          pokemon_nom: pp.pokemon_nom,
          player_pokemon_id: pp.id,
          nickname: pp.nickname,
          ko: false,
        })
      }
    })
    showToast('Pokémon soignés !')
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="max-w-5xl mx-auto">
      <div className="mb-3">
        <PokemonSearchInput
          options={addableOptions}
          onSelect={handleAddOwned}
          placeholder="Ajouter un Pokémon…"
        />
      </div>

      {/* Tri + soin */}
      <div className="flex items-center gap-2 flex-wrap mb-4">
        <FilterChips options={SORT_OPTIONS} value={sortKey} onChange={setSortKey} label="Trier par" />
        <span className="flex-1" />
        {sortedRoster.length > 0 && (
          <Button
            size="sm"
            variant="success"
            onClick={handleRestoreAll}
            icon={<PixelIcon src={STAT_ICON.hp} size={14} colored />}
          >
            Tout soigner
          </Button>
        )}
      </div>

      {loading ? (
        <LoadingBlock tone="dark" />
      ) : sortedRoster.length === 0 ? (
        <EmptyState tone="dark" title="Aucun Pokémon pour l'instant">
          Ajoute un Pokémon que tu as capturé avec le champ ci-dessus.
        </EmptyState>
      ) : (
        <>
          {renderGroup('Équipe', inTeam, player.is_npc ? `${team.length}` : `${team.length} / ${parameters.max_team_size}`)}
          {renderGroup('Pension', inDaycare, `${inDaycare.length}`)}
          {!player.is_npc && renderGroup('PC', inPc, `${inPc.length}`)}
        </>
      )}

      {isAdmin && sortedRoster.length > 0 && (
        <div className="mt-6 pt-4 border-t-2 border-night-3">
          <Button size="sm" variant="danger" onClick={handleDeleteAll}>
            Tout supprimer (MJ)
          </Button>
        </div>
      )}
      </div>

      {selected && (
        <PokemonDetailSheet
          context="pokemon"
          routed={routed}
          pokemon={pokemonByName.get(selected.pokemon_nom)}
          playerPokemon={selected}
          attacksByName={attacksByName}
          isAdmin={isAdmin}
          teamFull={teamFull}
          isNpc={player.is_npc}
          maxMoves={parameters.max_moves}
          onUpdateXp={updateXp}
          onRename={updateNickname}
          onToggleInTeam={handleToggleInTeam}
          onAddMove={addMove}
          onRemoveMove={removeMove}
          onDelete={handleDeleteOwned}
          onSetNextGiftAt={setNextGiftAt}
          pokemonByName={pokemonByName}
          itemsByName={itemsByName}
          evolutionsByPokemonNom={evolutionsByPokemonNom}
          playerItems={playerItems}
          onEvolve={evolvePokemon}
          onClose={() => closeCard()}
        />
      )}
    </div>
  )
}
