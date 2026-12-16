import { useState, useRef, useEffect, useMemo, type ReactNode } from 'react'
import type { Pokemon, PlayerPokemon, Attack, Item, PokemonEvolution } from '../types'
import { ownedPokemonName } from '../types'
import type { usePlayerItems } from '../hooks/usePlayerItems'
import { SheetShell } from './SheetShell'
import { EditableName } from './EditableName'
import { TypeBadge } from './TypeBadge'
import { StatRow } from './StatRow'
import { StatGrid } from './StatGrid'
import { StatCell } from './StatCell'
import { AbilityCard } from './AbilityCard'
import { MoveSearchInput } from './MoveSearchInput'
import { HpGauge } from './HpGauge'
import { XpGauge } from './XpGauge'
import { NumberInput } from './NumberInput'
import { ImageLightbox } from './ImageLightbox'
import { AudioDescriptionPlayer } from './AudioDescriptionPlayer'
import { AbilityReferencePopup } from './campaign/AbilityReferencePopup'
import { EyeOffIcon } from './icons/EyeOffIcon'
import { PixelIcon } from './icons/PixelIcon'
import { TrashIcon } from './icons/TrashIcon'
import { STAT_ICON, PC_ICON, GIFT_ICON } from '../lib/icons'
import { usePokemonHp, usePokemonStatus } from '../hooks/usePokemonVitals'
import { restoreVitals } from '../lib/pokemonVitals'
import { useHoldRepeat } from '../hooks/useHoldRepeat'
import { getMaxHp } from '../lib/maxHp'
import { getHpBreakdown, getDamageBreakdown, getMilestones, getMaxXp } from '../lib/xpBonuses'
import { getEvolutionOptions, isRandomEvolutionReady, pickRandomEvolution, type EvolutionOption } from '../lib/evolution'
import { usePensionConfig } from '../hooks/usePensionConfig'
import { usePensionXpGroups } from '../hooks/usePensionXpGroups'
import { computeProjectedDaycareXp, resolveApplicableXpGroup } from '../lib/pension'
import { getStatusInfo } from '../lib/status'
import { StatusSelect } from './StatusSelect'
import { getLocalisations, getAttaquesWithPreEvolutions, sortMovesByType } from '../lib/pokemonFacts'
import { toDatetimeLocalInput, fromDatetimeLocalInput } from '../lib/gifting'
import { BUTTON_STYLE } from '../lib/buttonStyles'
import { PIXEL_BORDER_SM } from '../lib/panelStyles'
import { logHistoryEvent } from '../lib/historyLog'
import { EvolutionPopup } from './EvolutionPopup'
import { useToast } from '../context/ToastContext'
import { Button, IconButton, PokemonSprite, Tag, useConfirm } from '@/ui'
import { CloseIcon } from './icons/CloseIcon'
import type { StatusId } from '../lib/status'

export type DetailContext = 'home' | 'pokemon' | 'pokedex'

// Références stables pour les appelants qui ne fournissent pas pokemonByName /
// evolutionsByPokemonNom (fiche ouverte hors contexte équipe/pension) — évite de
// recréer une Map à chaque rendu, ce qui casserait la mémoïsation.
const EMPTY_POKEMON_MAP = new Map<string, Pokemon>()
const EMPTY_EVOLUTIONS_MAP = new Map<string, PokemonEvolution[]>()

interface Props {
  context: DetailContext
  pokemon: Pokemon | undefined
  playerPokemon?: PlayerPokemon
  attacksByName: Map<string, Attack>
  isAdmin?: boolean
  onClose: () => void
  /** Passe au-dessus des popups z-50 (ex : ouvert depuis une table de rencontres déjà en popup) */
  elevated?: boolean
  /** La fiche a sa propre adresse (`/pokedex/025`, `/pokemon/12`). */
  routed?: boolean
  /** Boutons "affichage" (DisplayControlBar), fournis uniquement depuis ReferenceDispatcher */
  displayBar?: ReactNode

  // Instance possédée (contexts home / pokemon)
  teamFull?: boolean
  isNpc?: boolean
  maxMoves?: number
  onUpdateXp?: (id: number, xp: number) => void
  onRename?: (id: number, nickname: string | null) => void
  onToggleInTeam?: (id: number, inTeam: boolean) => void
  onAddMove?: (id: number, moveName: string) => void
  onRemoveMove?: (id: number, moveName: string) => void
  onDelete?: (id: number) => void
  onSetNextGiftAt?: (id: number, nextGiftAt: string | null) => void

  // Évolution (contexts home / pokemon)
  pokemonByName?: Map<string, Pokemon>
  itemsByName?: Map<string, Item>
  evolutionsByPokemonNom?: Map<string, PokemonEvolution[]>
  playerItems?: ReturnType<typeof usePlayerItems>
  onEvolve?: (id: number, newPokemonNom: string, newPokemonNumero: string | null) => Promise<void>

  // Context pokédex
  isDiscovered?: boolean
  ownedCount?: number
  onAddToRoster?: () => void
  onUndiscover?: () => void
  onDiscover?: () => void
}

// Bloc PV / Statut / XP d'une instance possédée — composant séparé pour isoler
// les hooks liés à l'instance (usePokemonHp exige la ligne player_pokemon).
function OwnedVitals({
  playerPokemon,
  pokemon,
  onUpdateXp,
  pokemonByName,
  itemsByName,
  evolutionsByPokemonNom,
  playerItems,
  onEvolve,
}: {
  playerPokemon: PlayerPokemon
  pokemon: Pokemon | undefined
  onUpdateXp?: (id: number, xp: number) => void
  pokemonByName?: Map<string, Pokemon>
  itemsByName?: Map<string, Item>
  evolutionsByPokemonNom?: Map<string, PokemonEvolution[]>
  playerItems?: ReturnType<typeof usePlayerItems>
  onEvolve?: (id: number, newPokemonNom: string, newPokemonNumero: string | null) => Promise<void>
}) {
  const maxHp = getMaxHp(playerPokemon, pokemon)
  const [hp, setHp] = usePokemonHp(playerPokemon, maxHp)
  const [status, setStatus] = usePokemonStatus(playerPokemon)
  const hpRef = useRef(hp)
  useEffect(() => { hpRef.current = hp }, [hp])
  const { showToast } = useToast()
  const [evolving, setEvolving] = useState<{
    fromSpecies: Pokemon | undefined
    toSpecies: Pokemon | undefined
    fromDisplayName: string
    toDisplayName: string
  } | null>(null)

  const combatBase = {
    pokemon_nom: playerPokemon.pokemon_nom,
    player_pokemon_id: playerPokemon.id,
    nickname: playerPokemon.nickname,
  }

  const handleSetHp = (value: number) => {
    const wasKo = hpRef.current <= 0
    setHp(value)
    const willBeKo = Math.max(0, Math.min(maxHp, value)) <= 0
    if (wasKo !== willBeKo) {
      void logHistoryEvent('combat', 'ko', playerPokemon.player_id, { ...combatBase, ko: willBeKo })
    }
  }

  const handleSetStatus = (value: StatusId) => {
    const prev = status
    setStatus(value)
    if (prev === value) return
    if (prev !== 'aucun') {
      void logHistoryEvent('combat', 'status_change', playerPokemon.player_id, { ...combatBase, status_id: prev, status_gained: false })
    }
    if (value !== 'aucun') {
      void logHistoryEvent('combat', 'status_change', playerPokemon.player_id, { ...combatBase, status_id: value, status_gained: true })
    }
  }

  const decrementHold = useHoldRepeat(() => handleSetHp(hpRef.current - 1))
  const incrementHold = useHoldRepeat(() => handleSetHp(hpRef.current + 1))
  const milestones = useMemo(() => getMilestones(pokemon), [pokemon])
  const maxXp = useMemo(() => getMaxXp(pokemon), [pokemon])

  const { config: pensionConfig } = usePensionConfig()
  const { xpGroupByPokemonNom } = usePensionXpGroups()

  const [liveNow, setLiveNow] = useState(() => Date.now())
  useEffect(() => {
    if (!playerPokemon.in_daycare) return
    const interval = window.setInterval(() => setLiveNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [playerPokemon.in_daycare])

  // Tant que ce pokémon est en Pension, l'XP réellement "gagnée" avance en
  // direct (même calcul que dans le popup Pension) mais n'est committée en base
  // que par le cron horaire (pension-tick.js) — on l'affiche quand même ici
  // pour que la jauge ne semble pas figée, sans permettre de l'éditer
  // manuellement (voir `disabled` plus bas) pour ne pas interférer avec le
  // suivi de plafond de la Pension. maxXp (déjà calculé plus haut) plafonne
  // aussi la projection : l'XP de pension ne doit jamais dépasser le max
  // naturel de la jauge de l'espèce.
  const displayXp = useMemo(() => {
    if (!playerPokemon.in_daycare) return playerPokemon.xp
    const applicable = resolveApplicableXpGroup(playerPokemon.pokemon_nom, xpGroupByPokemonNom, pensionConfig)
    const { committedXp, projectedExtraXp } = computeProjectedDaycareXp(playerPokemon, applicable, pensionConfig.tick_xp_amount, new Date(liveNow), maxXp)
    return committedXp + projectedExtraXp
  }, [playerPokemon, xpGroupByPokemonNom, pensionConfig, liveNow, maxXp])

  // Copie avec l'XP en direct, utilisée uniquement pour évaluer si une
  // évolution est prête (paliers atteints) — les mutations réelles restent sur playerPokemon.
  const effectiveForEvolution = useMemo(() => ({ ...playerPokemon, xp: displayXp }), [playerPokemon, displayXp])

  const handleXpChange = (xp: number) => {
    if (playerPokemon.in_daycare) return
    onUpdateXp?.(playerPokemon.id, xp)
  }

  const evolutionOptions = useMemo(() => {
    if (!pokemonByName || !itemsByName || !evolutionsByPokemonNom) return []
    return getEvolutionOptions(effectiveForEvolution, pokemon, evolutionsByPokemonNom, pokemonByName, itemsByName, playerItems?.inventory ?? [])
  }, [effectiveForEvolution, pokemon, evolutionsByPokemonNom, pokemonByName, itemsByName, playerItems?.inventory])

  // Objet de la première évolution avec condition (indépendant de la disponibilité
  // actuelle) — sert à remplacer le token "[objet]" dans les libellés de la jauge XP,
  // ex : "Évo. possible [objet]" -> texte + icône de l'objet requis.
  const evolutionConditionItem = useMemo(() => {
    if (!pokemon || !evolutionsByPokemonNom || !itemsByName) return null
    const rows = evolutionsByPokemonNom.get(pokemon.nom) ?? []
    const itemNom = rows.find((r) => r.condition_item_nom)?.condition_item_nom
    return itemNom ? itemsByName.get(itemNom) ?? null : null
  }, [pokemon, evolutionsByPokemonNom, itemsByName])

  const randomEvolutionReady = useMemo(() => isRandomEvolutionReady(effectiveForEvolution, pokemon), [effectiveForEvolution, pokemon])

  // Parallèle à handleEvolveClick, mais la cible n'est résolue qu'au clic (tirage
  // aléatoire parmi pokemon_evolutions) — toujours sans condition d'objet, donc
  // pas de branche de consommation d'objet ici.
  const handleRandomEvolveClick = () => {
    if (evolving != null || !onEvolve || !evolutionsByPokemonNom) return
    if (playerPokemon.in_daycare) {
      showToast("Ton pokémon ne peut pas évoluer tant qu'il est à la pension")
      return
    }
    const picked = pickRandomEvolution(playerPokemon.pokemon_nom, evolutionsByPokemonNom)
    if (!picked) return

    const fromDisplayName = ownedPokemonName(playerPokemon)
    const toDisplayName = picked.evolution_nom
    const fromSpecies = pokemon
    const toSpecies = pokemonByName?.get(picked.evolution_nom)

    setEvolving({ fromSpecies, toSpecies, fromDisplayName, toDisplayName })

    void (async () => {
      await onEvolve(playerPokemon.id, picked.evolution_nom, toSpecies?.numero ?? null)

      if (toSpecies) restoreVitals([{ id: playerPokemon.id, maxHp: getMaxHp({ ...playerPokemon, xp: 0 }, toSpecies) }])
      else setStatus('aucun')

      void logHistoryEvent('team', 'pokemon_evolve', playerPokemon.player_id, {
        pokemon_nom: playerPokemon.pokemon_nom,
        player_pokemon_id: playerPokemon.id,
        nickname: playerPokemon.nickname,
        to_pokemon_nom: picked.evolution_nom,
      })
    })()
  }

  const handleEvolveClick = (opt: EvolutionOption) => {
    if (evolving != null || !onEvolve) return

    if (playerPokemon.in_daycare) {
      showToast("Ton pokémon ne peut pas évoluer tant qu'il est à la pension")
      return
    }

    if (!opt.clickable) {
      const itemName = opt.conditionItem?.nom ?? opt.evolution.condition_item_nom
      showToast(`Il te faut ${itemName} pour faire évoluer ce Pokémon`)
      return
    }

    const fromDisplayName = ownedPokemonName(playerPokemon)
    const toDisplayName = opt.evolution.evolution_nom
    const fromSpecies = pokemon
    const toSpecies = opt.targetSpecies

    setEvolving({ fromSpecies, toSpecies, fromDisplayName, toDisplayName })

    void (async () => {
      await onEvolve(playerPokemon.id, opt.evolution.evolution_nom, toSpecies?.numero ?? null)

      if (opt.evolution.condition_item_nom && playerItems) {
        const row = playerItems.inventory.find((r) => r.item_nom === opt.evolution.condition_item_nom)
        if (row && row.quantity > 0) {
          const total = row.quantity - 1
          await playerItems.setQuantity(row, total)
          void logHistoryEvent('inventory', 'item_remove', playerPokemon.player_id, {
            item_nom: opt.evolution.condition_item_nom,
            delta: 1,
            total,
            source: `l'évolution de ${fromDisplayName}`,
          })
        }
      }

      // evolvePokemon remet toujours l'XP à 0 côté serveur — on calcule les PV max
      // sur cette base plutôt que sur playerPokemon.xp, qui est figé (fermeture) sur
      // l'XP d'avant évolution tant que ce composant n'a pas re-rendu avec les nouvelles props.
      if (toSpecies) restoreVitals([{ id: playerPokemon.id, maxHp: getMaxHp({ ...playerPokemon, xp: 0 }, toSpecies) }])
      else setStatus('aucun')

      void logHistoryEvent('team', 'pokemon_evolve', playerPokemon.player_id, {
        pokemon_nom: playerPokemon.pokemon_nom,
        player_pokemon_id: playerPokemon.id,
        nickname: playerPokemon.nickname,
        to_pokemon_nom: opt.evolution.evolution_nom,
      })
    })()
  }

  return (
    <div className="mb-3">
      <div className="flex items-center gap-3 mb-2">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-ink-muted-2 text-xs" aria-hidden>PV</span>
          <button
            {...decrementHold}
            aria-label="Retirer 1 PV"
            className={`w-9 h-9 rounded ${PIXEL_BORDER_SM} bg-cream-button text-ink hover:brightness-105`}
          >
            −
          </button>
          <NumberInput
            value={hp}
            onCommit={handleSetHp}
            label="Points de vie"
            className="w-14 bg-white border-2 border-ink rounded px-1 py-0.5 text-ink text-sm text-center outline-none"
          />
          <button
            {...incrementHold}
            aria-label="Ajouter 1 PV"
            className={`w-9 h-9 rounded ${PIXEL_BORDER_SM} bg-cream-button text-ink hover:brightness-105`}
          >
            +
          </button>
        </div>

        <StatusSelect value={status} onChange={handleSetStatus} />
      </div>

      {status !== 'aucun' && (
        <div
          className="mb-2 rounded px-3 py-2 text-xs border-2"
          style={{ borderColor: getStatusInfo(status).color, backgroundColor: `${getStatusInfo(status).color}22`, color: '#201c14' }}
        >
          <span className="font-bold" style={{ color: getStatusInfo(status).color }}>{getStatusInfo(status).label}</span>
          {' — '}{getStatusInfo(status).description}
        </div>
      )}

      <div className="flex flex-col">
        <HpGauge current={hp} max={maxHp} onChange={handleSetHp} />
        {maxXp != null ? (
          <div className="mt-3">
            <XpGauge
              xp={displayXp}
              max={maxXp}
              milestones={milestones}
              onXpChange={handleXpChange}
              evolutionItemIconUrl={evolutionConditionItem?.image_url ?? null}
              evolutionItemName={evolutionConditionItem?.nom ?? null}
              disabled={playerPokemon.in_daycare}
            />
          </div>
        ) : (
          <div className="flex items-center gap-2 mt-3">
            <span className="text-ink-muted-2 text-xs">Expérience</span>
            <button
              disabled={playerPokemon.in_daycare}
              onClick={() => handleXpChange(Math.max(0, displayXp - 1))}
              aria-label="Retirer 1 point d'expérience"
              className={`w-9 h-9 rounded ${PIXEL_BORDER_SM} bg-cream-button text-ink hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:brightness-100`}
            >
              −
            </button>
            <NumberInput
              value={displayXp}
              disabled={playerPokemon.in_daycare}
              onCommit={(v) => handleXpChange(Math.max(0, v))}
              label="Expérience"
              className="w-16 bg-white border-2 border-ink rounded px-1 py-0.5 text-xp-blue-ink font-bold text-sm text-center outline-none"
            />
            <button
              disabled={playerPokemon.in_daycare}
              onClick={() => handleXpChange(displayXp + 1)}
              aria-label="Ajouter 1 point d'expérience"
              className={`w-9 h-9 rounded ${PIXEL_BORDER_SM} bg-cream-button text-ink hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:brightness-100`}
            >
              +
            </button>
          </div>
        )}

        {evolutionOptions.length > 0 && (
          <div className="flex flex-col gap-2 mt-1">
            {evolutionOptions.map((opt) => (
              <button
                key={opt.evolution.id}
                disabled={evolving != null}
                onClick={() => handleEvolveClick(opt)}
                title={playerPokemon.in_daycare ? "Ne peut pas évoluer tant qu'il est à la pension" : undefined}
                className={`py-3 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 ${
                  opt.clickable && !playerPokemon.in_daycare
                    ? BUTTON_STYLE.yellow
                    : 'bg-night-3 text-tabbar-inactive border-2 border-ink-muted cursor-not-allowed'
                }`}
              >
                {opt.conditionItem?.image_url ? (
                  <img
                    src={opt.conditionItem.image_url}
                    alt=""
                    className={`w-6 h-6 object-contain ${opt.clickable && !playerPokemon.in_daycare ? '' : 'grayscale opacity-60'}`}
                  />
                ) : opt.targetSpecies?.image_miniature ? (
                  // Pas d'objet requis : plusieurs évolutions peuvent être proposées au choix du
                  // joueur (ex : Évoli) — l'icône de l'espèce cible permet de les distinguer.
                  <img
                    src={opt.targetSpecies.image_miniature}
                    alt=""
                    className={`pixelated w-6 h-6 object-contain ${opt.clickable && !playerPokemon.in_daycare ? '' : 'grayscale opacity-60'}`}
                  />
                ) : null}
                ✨ ÉVOLUTION !
              </button>
            ))}
          </div>
        )}

        {randomEvolutionReady && (
          <button
            disabled={evolving != null}
            onClick={handleRandomEvolveClick}
            title={playerPokemon.in_daycare ? "Ne peut pas évoluer tant qu'il est à la pension" : undefined}
            className={`mt-1 py-3 rounded-lg text-sm font-bold ${
              playerPokemon.in_daycare ? 'bg-night-3 text-tabbar-inactive border-2 border-ink-muted cursor-not-allowed' : BUTTON_STYLE.yellow
            }`}
          >
            ✨ ÉCLOSION !
          </button>
        )}
      </div>

      {evolving && (
        <EvolutionPopup
          fromSpecies={evolving.fromSpecies}
          toSpecies={evolving.toSpecies}
          fromDisplayName={evolving.fromDisplayName}
          toDisplayName={evolving.toDisplayName}
          onDone={() => setEvolving(null)}
        />
      )}
    </div>
  )
}

export function PokemonDetailSheet({
  context,
  pokemon,
  playerPokemon,
  attacksByName,
  isAdmin = false,
  onClose,
  elevated = false,
  routed = false,
  displayBar,
  teamFull = false,
  isNpc = false,
  maxMoves,
  onUpdateXp,
  onRename,
  onToggleInTeam,
  onAddMove,
  onRemoveMove,
  onDelete,
  onSetNextGiftAt,
  pokemonByName,
  itemsByName,
  evolutionsByPokemonNom,
  playerItems,
  onEvolve,
  isDiscovered = true,
  ownedCount = 0,
  onAddToRoster,
  onUndiscover,
  onDiscover,
}: Props) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const confirm = useConfirm()
  const askDelete = async () => {
    if (!playerPokemon) return
    const yes = await confirm({
      title: `Supprimer ${nom} ?`,
      message: `${nom} sera définitivement retiré de ton roster.`,
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (!yes) return
    onDelete?.(playerPokemon.id)
    onClose()
  }
  const [abilitiesOpen, setAbilitiesOpen] = useState(context === 'home')
  const [viewingAbility, setViewingAbility] = useState<Attack | null>(null)
  const nextGiftInputRef = useRef<HTMLInputElement>(null)

  const isOwnedContext = context !== 'pokedex' && playerPokemon != null

  const nom = (playerPokemon ? ownedPokemonName(playerPokemon) : pokemon?.nom) ?? '???'
  const numero = pokemon?.numero ?? playerPokemon?.pokemon_numero ?? '???'

  const localisations = getLocalisations(pokemon)
  const learnableAttaques = useMemo(
    () => sortMovesByType(
      getAttaquesWithPreEvolutions(pokemon, pokemonByName ?? EMPTY_POKEMON_MAP, evolutionsByPokemonNom ?? EMPTY_EVOLUTIONS_MAP),
      attacksByName,
      pokemon?.type
    ),
    [pokemon, pokemonByName, evolutionsByPokemonNom, attacksByName]
  )
  const canShowAttaques = isAdmin || isDiscovered

  // Stats : bonus d'XP inclus pour une instance possédée, valeurs brutes sinon
  const hpBreakdown = isOwnedContext ? getHpBreakdown(pokemon, playerPokemon!.xp) : null
  const dmgBreakdown = isOwnedContext ? getDamageBreakdown(pokemon, playerPokemon!.xp) : null
  const pvValue = hpBreakdown
    ? hpBreakdown.bonus > 0 ? `${hpBreakdown.total} (${hpBreakdown.base} + ${hpBreakdown.bonus})` : hpBreakdown.total
    : pokemon?.pv_base ?? '—'
  const degValue = dmgBreakdown
    ? dmgBreakdown.bonus > 0 ? `${dmgBreakdown.total} (${dmgBreakdown.base} + ${dmgBreakdown.bonus})` : dmgBreakdown.total
    : pokemon?.degats_base ?? '—'

  const knownMoves = useMemo(() => playerPokemon?.moves ?? [], [playerPokemon?.moves])
  // Ordre d'affichage uniquement : knownMoves garde l'ordre d'apprentissage
  // (utilisé pour le compteur et les tests d'appartenance).
  const sortedKnownMoves = useMemo(
    () => sortMovesByType(knownMoves, attacksByName, pokemon?.type),
    [knownMoves, attacksByName, pokemon?.type]
  )
  const addableMoves = useMemo(
    () => [...attacksByName.values()].filter((a) => !knownMoves.includes(a.nom)),
    [attacksByName, knownMoves]
  )
  const atMoveCap = maxMoves != null && knownMoves.length >= maxMoves
  // Re-trié APRÈS le filtre : le classement des types se calcule sur les
  // capacités réellement affichées, pas sur la liste complète (sinon un type
  // dopé par des capacités déjà apprises passerait devant).
  const notYetKnownLearnableAttaques = useMemo(
    () => sortMovesByType(learnableAttaques.filter((m) => !knownMoves.includes(m)), attacksByName, pokemon?.type),
    [learnableAttaques, knownMoves, attacksByName, pokemon?.type]
  )

  return (
    <SheetShell onClose={onClose} elevated={elevated} routed={routed} label={pokemon ? `Fiche de ${pokemon.nom}` : 'Fiche Pokémon'}>
      <div className="p-4">
        {/* En-tête */}
        <div className="flex items-center gap-3.5 mb-3">
          {/* Le sprite animé ; un appui ouvre l'illustration du Pokédex en grand quand il y en a une */}
          {pokemon?.image_miniature ? (
            <button
              onClick={() => setLightboxOpen(true)}
              aria-label={`Voir l'illustration de ${nom}`}
              className={`w-[104px] h-[104px] shrink-0 rounded-[var(--radius-pixel)] ${PIXEL_BORDER_SM} bg-cream-secondary flex items-center justify-center overflow-hidden cursor-zoom-in`}
            >
              <PokemonSprite pokemon={pokemon} size={96} />
            </button>
          ) : (
            <span
              className={`w-[104px] h-[104px] shrink-0 rounded-[var(--radius-pixel)] ${PIXEL_BORDER_SM} bg-cream-secondary flex items-center justify-center overflow-hidden`}
            >
              <PokemonSprite pokemon={pokemon} size={96} />
            </span>
          )}

          <div className="flex-1 min-w-0">
            <p className="text-xs text-ink-muted flex items-center gap-2">
              n° {numero}
              {isAdmin && pokemon?.cache && <Tag tone="gm">Caché</Tag>}
            </p>
            {isOwnedContext && playerPokemon && onRename ? (
              <EditableName
                value={nom}
                onCommit={(v) => onRename(playerPokemon.id, v || null)}
                className="text-2xl leading-tight text-ink"
              />
            ) : (
              <h2 className="text-2xl leading-tight text-ink truncate">{nom}</h2>
            )}
            {pokemon && <TypeBadge type={pokemon.type} small />}
          </div>

          <IconButton label="Fermer" tone="ghost" onClick={onClose} className="self-start">
            <CloseIcon className="w-5 h-5" />
          </IconButton>
        </div>

        {displayBar}

        {pokemon?.audio_url && <AudioDescriptionPlayer key={pokemon.id} audioUrl={pokemon.audio_url} />}

        {/* PV / Statut / XP (instance possédée uniquement) */}
        {isOwnedContext && playerPokemon && (
          <OwnedVitals
            playerPokemon={playerPokemon}
            pokemon={pokemon}
            onUpdateXp={onUpdateXp}
            pokemonByName={pokemonByName}
            itemsByName={itemsByName}
            evolutionsByPokemonNom={evolutionsByPokemonNom}
            playerItems={playerItems}
            onEvolve={onEvolve}
          />
        )}

        {/* Grille de stats numériques : icône + valeur uniquement */}
        <div className="mb-3">
          <StatGrid>
            <StatCell icon={<PixelIcon src={STAT_ICON.hp} size={22} />} title="PV de base" value={pvValue} />
            <StatCell icon={<PixelIcon src={STAT_ICON.damage} size={22} />} title="Dégâts de base" value={degValue} />
            {pokemon && (
              <StatCell icon={<PixelIcon src={STAT_ICON.distance} size={22} />} title="Distance de déplacement" value={`${pokemon.distance_deplacement} cases`} />
            )}
            {isAdmin && pokemon?.chances_capture && (
              <StatCell icon={<PixelIcon src={STAT_ICON.catchrate} size={22} />} title="Chances de capture (info admin)" value={pokemon.chances_capture} adminOnly />
            )}
          </StatGrid>
        </div>

        {pokemon && (
          <>
            {pokemon.transport && (
              <StatRow
                icon={<PixelIcon src={STAT_ICON.transport} size={22} />}
                title={`Transport : ${pokemon.transport}`}
                value={`${pokemon.transport}${pokemon.transport_value != null ? ` (${pokemon.transport_value})` : ''}`}
              />
            )}

            {/* Plus de ligne "Super efficace contre" ici : l'efficacité ne
                dépend plus de l'ESPÈCE mais du TYPE DE LA CAPACITÉ jouée face
                au type adverse (voir src/lib/typeChart.ts et l'onglet admin
                "Types"), une fiche d'espèce n'a donc plus rien à en dire. Les
                colonnes pokemon.super_efficace_1..4 restent importées du CSV,
                mais ne servent plus nulle part. */}

            {(pokemon.nom_talent || pokemon.description_talent) && (
              <div className="flex items-start gap-3 py-2 border-b border-ink/20">
                <span className="w-7 shrink-0 flex items-center justify-center">
                  <PixelIcon src={STAT_ICON.talent} size={22} />
                </span>
                <div className="flex-1">
                  {pokemon.nom_talent && (
                    <p className="text-hp-orange-ink text-sm font-bold">{pokemon.nom_talent}</p>
                  )}
                  {pokemon.description_talent && (
                    <p className="text-ink-muted text-sm mt-0.5">{pokemon.description_talent}</p>
                  )}
                </div>
              </div>
            )}

            {localisations.length > 0 && (
              <StatRow
                icon={<PixelIcon src={STAT_ICON.location} size={22} />}
                title="Localisation"
                value={
                  <div className="flex flex-col gap-0.5">
                    {localisations.map((l) => (
                      <span key={l}>{l}</span>
                    ))}
                  </div>
                }
              />
            )}
          </>
        )}

        {/* Capacités */}
        {isOwnedContext && playerPokemon ? (
          <div className="mt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-ink font-bold inline-flex items-center gap-1.5">
                <PixelIcon src={STAT_ICON.abilities} size={22} />
                Capacités{maxMoves != null ? ` (${knownMoves.length}/${maxMoves})` : ''}
              </span>
              <button
                onClick={() => setAbilitiesOpen((o) => !o)}
                className={`text-xs px-2.5 py-1 rounded-md ${BUTTON_STYLE.gray}`}
              >
                {abilitiesOpen ? 'Masquer' : 'Afficher'}
              </button>
            </div>
            {abilitiesOpen && (
              <>
                {knownMoves.length === 0 ? (
                  <p className="text-ink-muted-2 text-sm mb-2">Aucune capacité apprise.</p>
                ) : (
                  <div className="flex flex-col gap-2 mb-2">
                    {sortedKnownMoves.map((moveName) => {
                      const atk = attacksByName.get(moveName)
                      return atk ? (
                        <AbilityCard
                          key={moveName}
                          attack={atk}
                          onRemove={onRemoveMove ? () => onRemoveMove(playerPokemon.id, moveName) : undefined}
                          onClick={() => setViewingAbility(atk)}
                        />
                      ) : (
                        <span key={moveName} className="text-xs text-ink-muted-2 border border-ink/30 rounded px-1.5 py-0.5 self-start">
                          {moveName}
                        </span>
                      )
                    })}
                  </div>
                )}
                {onAddMove && !atMoveCap && (
                  <MoveSearchInput
                    options={addableMoves}
                    disabled={false}
                    onSelect={(a) => onAddMove(playerPokemon.id, a.nom)}
                  />
                )}

                {canShowAttaques && notYetKnownLearnableAttaques.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs text-ink-muted-2 font-bold mb-1.5 block">Capacités apprenables</span>
                    <div className="flex flex-wrap gap-1.5">
                      {notYetKnownLearnableAttaques.map((moveName) => {
                        const atk = attacksByName.get(moveName)
                        return atk ? (
                          <button key={moveName} type="button" onClick={() => setViewingAbility(atk)} className="cursor-pointer">
                            <TypeBadge type={atk.type} label={atk.nom} small />
                          </button>
                        ) : (
                          <span key={moveName} className="text-xs text-ink-muted-2 border border-ink/30 rounded px-1.5 py-0.5">
                            {moveName}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          canShowAttaques && learnableAttaques.length > 0 && (
            <div className="mt-3">
              <span className="text-sm text-ink font-bold inline-flex items-center gap-1.5 mb-2">
              <PixelIcon src={STAT_ICON.abilities} size={22} />
              Capacités apprenables
            </span>
              <div className="flex flex-wrap gap-1.5">
                {learnableAttaques.map((moveName) => {
                  const atk = attacksByName.get(moveName)
                  return atk ? (
                    <button key={moveName} type="button" onClick={() => setViewingAbility(atk)} className="cursor-pointer">
                      <TypeBadge type={atk.type} label={atk.nom} small />
                    </button>
                  ) : (
                    <span key={moveName} className="text-xs text-ink-muted-2 border border-ink/30 rounded px-1.5 py-0.5">
                      {moveName}
                    </span>
                  )
                })}
              </div>
            </div>
          )
        )}

        {/* Pied de fiche — l'action contextuelle, épinglée en bas de la feuille. Les enveloppes sont en `contents`
            pour que la zone collante soit toute la fiche, pas seulement le pied. */}
        <div className="contents">
          {isOwnedContext && playerPokemon && (
            <div className="sticky bottom-0 z-10 mt-4 -mx-4 px-4 py-3 bg-cream border-t-2 border-rule flex gap-2 items-start">
              {!isNpc && playerPokemon.in_daycare ? (
                <p className="flex-1 min-h-[48px] flex items-center justify-center text-center text-sm font-bold text-ink-muted bg-cream-secondary border-2 border-rule rounded-[var(--radius-pixel)] px-2">
                  En pension : récupère-le depuis la Pension Pokémon
                </p>
              ) : !isNpc && (
                playerPokemon.in_team ? (
                  <Button
                    variant="blue"
                    block
                    icon={<PixelIcon src={PC_ICON} size={16} colored />}
                    onClick={() => onToggleInTeam?.(playerPokemon.id, false)}
                  >
                    Mettre au PC
                  </Button>
                ) : (
                  <Button
                    variant="success"
                    block
                    disabled={teamFull}
                    reason={teamFull ? 'Équipe pleine : mets d’abord un Pokémon au PC' : undefined}
                    onClick={() => onToggleInTeam?.(playerPokemon.id, true)}
                  >
                    Ajouter à l'équipe
                  </Button>
                )
              )}
              {onDelete && (
                <IconButton label={`Supprimer ${nom}`} onClick={askDelete}>
                  <TrashIcon className="w-5 h-5" />
                </IconButton>
              )}
            </div>
          )}

          {isAdmin && isOwnedContext && playerPokemon && playerPokemon.in_team && !isNpc && onSetNextGiftAt && (
            <div className={`mt-3 p-3 rounded-lg ${PIXEL_BORDER_SM} bg-cream-secondary`}>
              <p className="text-ink-muted-2 text-xs font-bold mb-2 inline-flex items-center gap-1.5"><PixelIcon src={GIFT_ICON} size={14} colored /> Prochain cadeau (admin)</p>
              <div className="flex gap-2">
                <input
                  key={`${playerPokemon.id}-${playerPokemon.next_gift_at}`}
                  ref={nextGiftInputRef}
                  type="datetime-local"
                  defaultValue={toDatetimeLocalInput(playerPokemon.next_gift_at)}
                  className="flex-1 min-w-0 bg-white border-2 border-ink rounded px-2 py-1.5 text-ink text-sm outline-none"
                />
                <button
                  onClick={() => {
                    const v = nextGiftInputRef.current?.value ?? ''
                    onSetNextGiftAt(playerPokemon.id, v ? fromDatetimeLocalInput(v) : null)
                  }}
                  className={`px-3 py-1.5 rounded text-sm font-bold ${BUTTON_STYLE.yellow}`}
                >
                  Enregistrer
                </button>
              </div>
              <button
                onClick={() => onSetNextGiftAt(playerPokemon.id, new Date().toISOString())}
                className={`mt-2 w-full py-1.5 rounded text-xs font-bold ${BUTTON_STYLE.green}`}
              >
                ⚡ Disponible maintenant
              </button>
            </div>
          )}

          {context === 'pokedex' && (isDiscovered || isAdmin) && (
            <div className="contents">
              {isDiscovered && ownedCount > 0 && (
                <p className="mt-4 text-center text-xs text-grass-ink">✓ Déjà dans ton roster ({ownedCount})</p>
              )}
              {((isDiscovered && onAddToRoster) || (isAdmin && !isDiscovered && onDiscover)) && (
                <div className="sticky bottom-0 z-10 mt-2 -mx-4 px-4 py-3 bg-cream border-t-2 border-rule flex flex-col gap-2">
                  {isDiscovered && onAddToRoster && (
                    <Button variant="blue" block onClick={onAddToRoster}>
                      + {teamFull ? 'Ajouter à mon PC' : 'Ajouter à mon équipe'}
                    </Button>
                  )}
                  {isAdmin && !isDiscovered && onDiscover && (
                    <Button variant="success" block onClick={onDiscover}>
                      ✓ Marquer comme découvert (MJ)
                    </Button>
                  )}
                </div>
              )}
              {isDiscovered && !isAdmin && onUndiscover && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  icon={<EyeOffIcon className="w-4 h-4" />}
                  onClick={onUndiscover}
                >
                  Marquer comme non découvert
                </Button>
              )}
            </div>
          )}
        </div>

        {isAdmin && pokemon?.cache && pokemon?.code && (
          <p className="mt-3 text-center text-xs text-purple-900 bg-purple-100 border border-purple-700 rounded px-2 py-1.5">
            Code secret (admin) : <span className="font-bold tracking-widest">{pokemon.code}</span>
          </p>
        )}
      </div>

      {viewingAbility && (
        <AbilityReferencePopup
          attack={viewingAbility}
          elevated={elevated}
          onClose={() => setViewingAbility(null)}
          addToPokemon={
            isOwnedContext && playerPokemon && onAddMove && !knownMoves.includes(viewingAbility.nom)
              ? {
                  pokemonName: nom,
                  atCap: atMoveCap,
                  atCapMessage: `${nom} a déjà ${maxMoves ?? knownMoves.length} capacités`,
                  onAdd: () => {
                    onAddMove(playerPokemon.id, viewingAbility.nom)
                    setViewingAbility(null)
                  },
                }
              : undefined
          }
        />
      )}

      {lightboxOpen && pokemon?.image_miniature && (
        <ImageLightbox
          src={pokemon.image_miniature}
          alt={nom}
          onClose={() => setLightboxOpen(false)}
        />
      )}


    </SheetShell>
  )
}
