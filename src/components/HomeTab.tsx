import { useState, useEffect, useRef } from 'react'
import type { Player, Pokemon, Attack, Item, PlayerPokemon, PokemonEvolution } from '../types'
import { DEFAULT_ACCUEIL_IMAGE_URL, ownedPokemonName, POKEDOLLAR_ITEM_NAME } from '../types'
import { usePlayerPokemon } from '../hooks/usePlayerPokemon'
import { usePlayerItems } from '../hooks/usePlayerItems'
import { useAdminParameters } from '../hooks/useAdminParameters'
import { useDisplayAssets } from '../hooks/useDisplayAssets'
import { useGiftLootboxes } from '../hooks/useGiftLootboxes'
import { useToast } from '../context/ToastContext'
import { RoamingPokemonSprite } from './RoamingPokemonSprite'
import { setAttractTarget, setGlobalDragActive, clampToBounds, type RoamPos } from '../hooks/useRoamPosition'
import { PokemonDetailSheet } from './PokemonDetailSheet'
import { GiftPopup, type GiftReward } from './GiftPopup'
import { PixelIcon } from './icons/PixelIcon'
import { PHOTO_ICON, DISPLAYER_ICON } from '../lib/icons'
import type { Activity } from '../app/useActivities'
import { linkClick, usePath } from '../app/router'
import { Button, Tag, cx } from '@/ui'
import { isGiftReady, resolveLootboxForSpecies, drawLootboxReward, randomNextGiftAt, maybeResetGiftTimerOnEntry } from '../lib/gifting'
import { logHistoryEvent } from '../lib/historyLog'

interface Props {
  player: Player | null
  isAdmin: boolean
  pokemonByName: Map<string, Pokemon>
  attacksByName: Map<string, Attack>
  itemsByName: Map<string, Item>
  playerItems: ReturnType<typeof usePlayerItems>
  evolutionsByPokemonNom: Map<string, PokemonEvolution[]>
  /** Les activités ouvertes à ce joueur, avec leur état (app/useActivities). */
  activities: Activity[]
  canScan: boolean
  onScan: () => void
  onRequestLogin: () => void
  /** Le mode En ligne est actif : on propose d'ouvrir l'écran partagé. */
  onlineAvailable: boolean
  onOpenOnline: () => void
}

// Fond d'accueil : image configurable dans Admin → Paramètres.
// "cover" priorise le remplissage de la hauteur (c'est déjà le facteur
// limitant sur écran étroit) mais évite les bandes vides sur écran large
// en agrandissant l'image jusqu'à couvrir aussi la largeur, quitte à
// rogner un peu le haut/bas.
const homeBgStyle = (url: string): React.CSSProperties => ({
  backgroundColor: '#4f9a41',
  backgroundImage: `url(${url})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
})

export function HomeTab({ player, isAdmin, pokemonByName, attacksByName, itemsByName, playerItems, evolutionsByPokemonNom, activities, canScan, onScan, onRequestLogin, onlineAvailable, onOpenOnline }: Props) {
  const { roster, updateXp, updateNickname, evolvePokemon, toggleInTeam, setNextGiftAt, addMove, removeMove, deleteOwnedPokemon } = usePlayerPokemon(player?.id ?? null)
  const { pokedollars, addItems, setPokedollars } = playerItems
  const { parameters } = useAdminParameters()
  const { backgrounds } = useDisplayAssets()
  const { lootboxes, lootboxItems, speciesAssignments } = useGiftLootboxes()
  const { showToast } = useToast()

  const sceneRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  // true uniquement quand la fiche est ouverte depuis Safari, qui doit rester
  // ouvert derrière (contrairement à Mini-Jeux/Pension qui se ferment) — la
  // fiche doit alors passer au-dessus du popup Safari (z-50) plutôt que
  // d'être masquée par lui.
  const [selectedElevated, setSelectedElevated] = useState(false)
  const [jumpingId, setJumpingId] = useState<number | null>(null)
  const [giftPokemonId, setGiftPokemonId] = useState<number | null>(null)
  const [giftReward, setGiftReward] = useState<GiftReward | null>(null)
  // Recalcul périodique de "maintenant" pour détecter les cadeaux devenus prêts
  // pendant que l'app reste ouverte — pas de compte à rebours affiché, juste
  // une réévaluation silencieuse toutes les 30s.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(interval)
  }, [])

  const team = roster.filter((r) => r.in_team)
  const teamFull = player?.is_npc ? false : team.length >= parameters.max_team_size
  const selected = roster.find((r) => r.id === selectedId) ?? null
  const giftPokemon = roster.find((r) => r.id === giftPokemonId) ?? null

  const hasGift = (pp: PlayerPokemon) =>
    parameters.feature_gifting_enabled && isGiftReady(pp, player?.is_npc ?? false, new Date(now))

  // Saut aléatoire : un seul membre de l'équipe à la fois, toutes les 5–10 s
  const teamRef = useRef(team)
  useEffect(() => { teamRef.current = team }, [team])

  useEffect(() => {
    let cancelled = false
    let loopTimer: number
    let endTimer: number

    const loop = () => {
      loopTimer = window.setTimeout(() => {
        if (cancelled) return
        const current = teamRef.current
        if (current.length > 0) {
          const pick = current[Math.floor(Math.random() * current.length)]
          setJumpingId(pick.id)
          endTimer = window.setTimeout(() => { if (!cancelled) setJumpingId(null) }, 600)
        }
        loop()
      }, 5000 + Math.random() * 5000)
    }
    loop()

    return () => {
      cancelled = true
      clearTimeout(loopTimer)
      clearTimeout(endTimer)
    }
  }, [])

  const handleToggleInTeam = async (id: number, inTeam: boolean) => {
    const pp = roster.find((r) => r.id === id)
    await toggleInTeam(id, inTeam)
    if (pp) {
      if (player) {
        void logHistoryEvent('team', 'pokemon_move', player.id, {
          pokemon_nom: pp.pokemon_nom,
          player_pokemon_id: pp.id,
          nickname: pp.nickname,
          destination: inTeam ? 'team' : 'pc',
        })
      }
      await maybeResetGiftTimerOnEntry({
        giftingEnabled: parameters.feature_gifting_enabled,
        isNpc: player?.is_npc ?? false,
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

  const openGift = (pp: PlayerPokemon) => {
    const lootbox = resolveLootboxForSpecies(pp.pokemon_nom, lootboxes, speciesAssignments)
    const drawn = lootbox ? drawLootboxReward(lootbox.id, lootboxItems) : null
    setGiftReward(drawn ? { itemNom: drawn.item_nom, quantity: drawn.quantity } : null)
    setGiftPokemonId(pp.id)
  }

  const handleClaimGift = async () => {
    if (giftPokemon && giftReward) {
      const source = ownedPokemonName(giftPokemon)
      if (giftReward.itemNom === POKEDOLLAR_ITEM_NAME) {
        const total = pokedollars + giftReward.quantity
        await setPokedollars(total)
        if (player) {
          void logHistoryEvent('inventory', 'item_gift', player.id, { item_nom: POKEDOLLAR_ITEM_NAME, delta: giftReward.quantity, total, source })
        }
      } else {
        const existing = playerItems.inventory.find((r) => r.item_nom === giftReward.itemNom)
        const total = (existing?.quantity ?? 0) + giftReward.quantity
        await addItems(giftReward.itemNom, giftReward.quantity)
        if (player) {
          void logHistoryEvent('inventory', 'item_gift', player.id, { item_nom: giftReward.itemNom, delta: giftReward.quantity, total, source })
        }
      }
      const lootbox = resolveLootboxForSpecies(giftPokemon.pokemon_nom, lootboxes, speciesAssignments)
      if (lootbox) await setNextGiftAt(giftPokemon.id, randomNextGiftAt(lootbox))
    }
    setGiftPokemonId(null)
    setGiftReward(null)
  }

  const handleDelete = async (id: number) => {
    const pp = roster.find((r) => r.id === id)
    await deleteOwnedPokemon(id)
    setSelectedId(null)
    showToast(`${pp ? ownedPokemonName(pp) : 'Pokémon'} supprimé.`)
  }

  // --- Appel de l'équipe (appui maintenu sur le décor) ----------------------
  // Tant que l'appui dure, toute l'équipe converge vers le point touché ; au
  // relâchement chacun s'arrête net une seconde, puis reprend sa déambulation.
  const attractPointerRef = useRef<number | null>(null)
  const attractFrameRef = useRef<number | null>(null)
  const attractPendingRef = useRef<RoamPos | null>(null)
  const attractPauseTimerRef = useRef<number | undefined>(undefined)

  const scenePoint = (clientX: number, clientY: number): RoamPos | null => {
    const scene = sceneRef.current
    if (!scene) return null
    const rect = scene.getBoundingClientRect()
    // Borné à la zone sûre : le point suit le doigt, mais un Pokémon ne doit
    // jamais finir à cheval sur un bord de la scène.
    return clampToBounds({
      left: ((clientX - rect.left) / rect.width) * 100,
      bottom: ((rect.bottom - clientY) / rect.height) * 100,
    }, scene)
  }

  // Les `pointermove` peuvent arriver plus vite que l'affichage (pointeurs
  // haute fréquence, événements coalescés) : une seule diffusion par frame
  // suffit, chaque sprite faisant une mesure de position à chaque diffusion.
  const pushAttractTarget = (point: RoamPos) => {
    attractPendingRef.current = point
    if (attractFrameRef.current !== null) return
    attractFrameRef.current = window.requestAnimationFrame(() => {
      attractFrameRef.current = null
      if (attractPointerRef.current !== null && attractPendingRef.current) {
        setAttractTarget(attractPendingRef.current)
      }
    })
  }

  const beginAttract = (e: React.PointerEvent) => {
    const scene = sceneRef.current
    const point = scenePoint(e.clientX, e.clientY)
    if (!scene || !point) return
    // Un appui qui retombe pendant la pause d'après-appel doit l'annuler — et
    // surtout lever le gel, sinon plus personne ne redéambulerait ensuite.
    if (attractPauseTimerRef.current !== undefined) {
      window.clearTimeout(attractPauseTimerRef.current)
      attractPauseTimerRef.current = undefined
      setGlobalDragActive(false)
    }
    attractPointerRef.current = e.pointerId
    setAttractTarget(point)
    scene.setPointerCapture(e.pointerId)
  }

  const endAttract = () => {
    attractPointerRef.current = null
    attractPendingRef.current = null
    if (attractFrameRef.current !== null) {
      cancelAnimationFrame(attractFrameRef.current)
      attractFrameRef.current = null
    }
    setAttractTarget(null)
    // Fige chaque sprite exactement là où il est arrivé (le gel réutilisé ici
    // recopie la position visuelle réelle dans l'état), puis on relâche au
    // bout d'une seconde pour laisser la déambulation reprendre.
    setGlobalDragActive(true)
    attractPauseTimerRef.current = window.setTimeout(() => {
      attractPauseTimerRef.current = undefined
      setGlobalDragActive(false)
    }, 1000)
  }

  useEffect(() => {
    return () => {
      if (attractFrameRef.current !== null) cancelAnimationFrame(attractFrameRef.current)
      if (attractPauseTimerRef.current !== undefined) window.clearTimeout(attractPauseTimerRef.current)
      // Démontage en plein appel (changement d'onglet) : ne pas laisser la
      // déambulation gelée pour de bon.
      setAttractTarget(null)
      setGlobalDragActive(false)
    }
  }, [])

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
    <div
      ref={sceneRef}
      role="group"
      aria-label="Ton équipe se promène (touche le décor pour l'appeler)"
      className="relative overflow-hidden [container-type:size] h-[42dvh] min-h-[240px] max-h-[420px] lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1 shrink-0 border-b-4 lg:border-b-0 lg:border-r-4 border-ink"
      style={homeBgStyle(parameters.accueil_image_url?.trim() || backgrounds[0]?.image_url || DEFAULT_ACCUEIL_IMAGE_URL)}
      // Seul un appui sur le décor lui-même appelle l'équipe : sur un sprite ou
      // un widget, l'événement porte une autre cible et remonte simplement ici.
      // (Le cas du pixel transparent d'un sprite est traité par celui-ci, qui
      // renvoie vers `beginAttract` — cf. `onBackgroundPress`.)
      onPointerDown={(e) => { if (e.target === e.currentTarget) beginAttract(e) }}
      onPointerMove={(e) => {
        if (attractPointerRef.current !== e.pointerId) return
        const point = scenePoint(e.clientX, e.clientY)
        if (point) pushAttractTarget(point)
      }}
      onPointerUp={(e) => { if (attractPointerRef.current === e.pointerId) endAttract() }}
      onPointerCancel={(e) => { if (attractPointerRef.current === e.pointerId) endAttract() }}
    >
      {/* Équipe en déambulation */}
      {team.map((pp, idx) => (
        <RoamingPokemonSprite
          key={pp.id}
          playerPokemon={pp}
          pokemon={pokemonByName.get(pp.pokemon_nom)}
          index={idx}
          isJumping={jumpingId === pp.id}
          hasGift={hasGift(pp)}
          containerRef={sceneRef}
          onClick={() => (hasGift(pp) ? openGift(pp) : setSelectedId(pp.id))}
          onBackgroundPress={beginAttract}
        />
      ))}

      {/* États vides */}
      {!player ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <p className="text-grass-ink text-base bg-cream/90 px-4 py-2.5 rounded-lg border-2 border-ink">
            Connecte-toi pour voir ton équipe.
          </p>
          <Button variant="success" onClick={onRequestLogin}>
            Se connecter
          </Button>
        </div>
      ) : team.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 bg-cream/90 px-4 py-3 rounded-lg border-2 border-ink text-grass-ink">
            <p className="text-base">Aucun Pokémon dans l'équipe.</p>
            <a href="/pokemon" onClick={linkClick('/pokemon')} className="text-sm font-bold underline">
              Choisir dans mes Pokémon
            </a>
          </div>
        </div>
      ) : null}

    </div>

    <HomePanel
      player={player}
      activities={activities}
      canScan={canScan}
      onScan={onScan}
      onlineAvailable={onlineAvailable}
      onOpenOnline={onOpenOnline}
    />

      {selected && (
        <PokemonDetailSheet
          context="home"
          elevated={selectedElevated}
          pokemon={pokemonByName.get(selected.pokemon_nom)}
          playerPokemon={selected}
          attacksByName={attacksByName}
          isAdmin={isAdmin}
          teamFull={teamFull}
          isNpc={player?.is_npc ?? false}
          maxMoves={parameters.max_moves}
          onUpdateXp={updateXp}
          onRename={updateNickname}
          onToggleInTeam={handleToggleInTeam}
          onAddMove={addMove}
          onRemoveMove={removeMove}
          onDelete={handleDelete}
          onSetNextGiftAt={setNextGiftAt}
          pokemonByName={pokemonByName}
          itemsByName={itemsByName}
          evolutionsByPokemonNom={evolutionsByPokemonNom}
          playerItems={playerItems}
          onEvolve={evolvePokemon}
          onClose={() => { setSelectedId(null); setSelectedElevated(false) }}
        />
      )}

      {giftPokemon && (
        <GiftPopup
          pokemonDisplayName={ownedPokemonName(giftPokemon)}
          reward={giftReward}
          itemsByName={itemsByName}
          pokedollarImageUrl={itemsByName.get(POKEDOLLAR_ITEM_NAME)?.image_url}
          onConfirm={handleClaimGift}
        />
      )}

    </div>
  )
}

/**
 * Sous la scène (à sa droite sur PC) : les activités en cartes, chacune avec une ligne d'état vivante, puis le
 * scan, l'action principale de l'accueil.
 */
function HomePanel({
  player,
  activities,
  canScan,
  onScan,
  onlineAvailable,
  onOpenOnline,
}: {
  player: Player | null
  activities: Activity[]
  canScan: boolean
  onScan: () => void
  onlineAvailable: boolean
  onOpenOnline: () => void
}) {
  const path = usePath()
  return (
    <section
      aria-labelledby="home-activities"
      className="flex flex-col gap-3 p-4 lg:w-[400px] lg:shrink-0 lg:overflow-y-auto bg-app-bg"
    >
      {canScan && (
        <Button variant="primary" size="lg" block onClick={onScan} icon={<PixelIcon src={PHOTO_ICON} size={26} colored />}>
          Scanner un Pokémon
        </Button>
      )}
      <h2 id="home-activities" className="text-cream text-xl font-bold mt-1">
        Activités
      </h2>
      {!player ? (
        <p className="text-cream/80 text-base">Connecte-toi pour jouer aux activités de la campagne.</p>
      ) : activities.length === 0 && !onlineAvailable ? (
        <p className="text-cream/80 text-base">Aucune activité ouverte pour l'instant : le MJ les ouvrira au fil de la campagne.</p>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
          {activities.map((a) => {
            const href = `/activites/${a.id}`
            return (
              <li key={a.id}>
                <a
                  href={href}
                  onClick={linkClick(href)}
                  aria-current={path === href ? 'page' : undefined}
                  className={cx(
                    'flex items-center gap-3 min-h-[72px] p-2.5 pr-3 rounded-[var(--radius-pixel)] border-[3px] bg-cream text-ink shadow-[var(--shadow-pixel)]',
                    'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-transform',
                    a.ready ? 'border-gold' : 'border-ink',
                  )}
                >
                  <span className={cx('w-12 h-12 shrink-0 rounded-full border-2 border-ink flex items-center justify-center bg-gradient-to-br', a.tint)}>
                    <img src={a.icon} alt="" className="pixelated w-8 h-8 object-contain" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="text-lg font-bold leading-tight truncate">{a.name}</span>
                      {a.gmOnly && <Tag tone="gm">MJ seul</Tag>}
                    </span>
                    <span className={cx('block text-sm leading-tight truncate', a.ready ? 'text-gm-ink font-bold' : 'text-ink-muted')}>
                      {a.status}
                    </span>
                  </span>
                  {a.ready && <Tag tone="gold">Prêt</Tag>}
                  <svg aria-hidden viewBox="0 0 16 16" className="w-4 h-4 shrink-0 text-ink-muted" fill="currentColor">
                    <path d="M5 2h2v2h2v2h2v4H9v2H7v2H5v-2h2v-2h2V6H7V4H5V2Z" />
                  </svg>
                </a>
              </li>
            )
          })}
          {onlineAvailable && (
            <li>
              <button
                type="button"
                onClick={onOpenOnline}
                className="w-full flex items-center gap-3 min-h-[72px] p-2.5 pr-3 rounded-[var(--radius-pixel)] border-[3px] border-ink bg-cream text-ink shadow-[var(--shadow-pixel)] text-left active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              >
                <span className="w-12 h-12 shrink-0 rounded-full border-2 border-ink flex items-center justify-center bg-gradient-to-br from-hp-orange to-[#8a4a0f]">
                  <img src={DISPLAYER_ICON} alt="" className="pixelated w-8 h-8 object-contain" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-lg font-bold leading-tight">Écran partagé</span>
                  <span className="block text-sm text-ink-muted leading-tight">S'ouvre dans un nouvel onglet</span>
                </span>
                <span aria-hidden className="text-ink-muted">↗</span>
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}
