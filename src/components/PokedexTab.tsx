import { useState, useMemo, useRef, useEffect } from 'react'
import type { Pokemon, Attack, PlayerPokemon, PokemonEvolution } from '../types'
import { TypeBadge } from './TypeBadge'
import { PokemonDetailSheet } from './PokemonDetailSheet'
import { normalizeSearch } from '../lib/normalizeSearch'
import { PixelIcon } from './icons/PixelIcon'
import { NAV_ICON, PHOTO_ICON } from '../lib/icons'
import { goBack, navigate } from '@/app/router'
import { BottomDock, Button, EmptyState, FilterChips, IconButton, PokemonIcon, SearchField, Tag, useConfirm } from '@/ui'

type SortKey = 'numero' | 'type' | 'alpha'
type LayoutKey = 'grid' | 'list'

// Colonnes fluides : taille mini fixe, et jusqu'à 8 colonnes sur grand écran
export const POKEDEX_GRID_COLS = 'repeat(auto-fill, minmax(max(96px, 11.5%), 1fr))'

/**
 * La vignette d'un Pokémon dans le Pokédex : l'image du Pokédex (`image_miniature`), qui remplit sa case comme
 * avant la refonte ; l'icône de menu seulement quand le Pokédex n'a pas d'image.
 */
function DexThumb({ pokemon, dim, small }: { pokemon: Pokemon; dim?: boolean; small?: boolean }) {
  const [broken, setBroken] = useState(false)
  const dimCls = dim ? 'grayscale opacity-60' : ''
  if (pokemon.image_miniature && !broken) {
    return (
      <img
        src={pokemon.image_miniature}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setBroken(true)}
        className={`pixelated object-contain ${small ? 'w-12 h-12' : 'w-full h-full p-1'} ${dimCls}`}
      />
    )
  }
  return <PokemonIcon pokemon={pokemon} scale={small ? 1.25 : 2.5} className={dimCls} />
}

interface Props {
  pokemon: Pokemon[]
  discovered: Set<string>
  isAdmin: boolean
  attacksByName: Map<string, Attack>
  pokemonByName: Map<string, Pokemon>
  evolutionsByPokemonNom: Map<string, PokemonEvolution[]>
  roster: PlayerPokemon[]
  teamFull: boolean
  canAddToRoster: boolean
  onAddToRoster: (p: Pokemon) => void
  onDiscover: (p: Pokemon) => Promise<void> | void
  onUndiscover: (p: Pokemon) => void
  canScan: boolean
  onScan: () => void
  onManualDiscover: () => void
  /** La fiche ouverte vient de l'adresse (`/pokedex/025`) : le bouton retour du téléphone la ferme. */
  openNumero: string | null
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'numero', label: 'N°' },
  { value: 'type', label: 'Type' },
  { value: 'alpha', label: 'A-Z' },
]

const openEntry = (p: Pokemon, replace = false) =>
  navigate(`/pokedex/${encodeURIComponent(p.numero)}`, { replace })

export function PokedexTab({
  pokemon,
  discovered,
  isAdmin,
  attacksByName,
  pokemonByName,
  evolutionsByPokemonNom,
  roster,
  teamFull,
  canAddToRoster,
  onAddToRoster,
  onDiscover,
  onUndiscover,
  canScan,
  onScan,
  onManualDiscover,
  openNumero,
}: Props) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('numero')
  const [layout, setLayout] = useState<LayoutKey>('grid')
  const confirm = useConfirm()

  const cellRefs = useRef(new Map<string, HTMLButtonElement>())

  const availableTypes = useMemo(() => {
    const visible = isAdmin ? pokemon : pokemon.filter((p) => !p.cache)
    return [...new Set(visible.map((p) => p.type))].sort()
  }, [pokemon, isAdmin])

  const ownedNames = useMemo(() => new Set(roster.map((r) => r.pokemon_nom)), [roster])

  const filteredPokemon = useMemo(() => {
    const hasFilter = search !== '' || typeFilter !== ''
    const q = normalizeSearch(search)
    const list = pokemon.filter((p) => {
      // Hors admin : caché non découvert → toujours invisible
      // Hors admin + filtre actif : non découvert → invisible (recherche sur découverts seulement)
      if (!isAdmin && !discovered.has(p.nom) && (p.cache || hasFilter)) return false
      if (q && !normalizeSearch(p.nom).includes(q) && !p.numero.includes(q)) return false
      if (typeFilter && p.type !== typeFilter) return false
      return true
    })
    const byNumero = (a: Pokemon, b: Pokemon) => a.numero.localeCompare(b.numero, undefined, { numeric: true })
    const sorted = [...list]
    if (sortKey === 'type') {
      sorted.sort((a, b) => a.type.localeCompare(b.type) || byNumero(a, b))
    } else if (sortKey === 'alpha') {
      // Les non-découverts (nom inconnu hors admin) partent en fin de liste
      sorted.sort((a, b) => {
        const aKnown = isAdmin || discovered.has(a.nom)
        const bKnown = isAdmin || discovered.has(b.nom)
        if (aKnown !== bKnown) return aKnown ? -1 : 1
        if (!aKnown) return byNumero(a, b)
        return a.nom.localeCompare(b.nom, 'fr')
      })
    } else {
      sorted.sort(byNumero)
    }
    return sorted
  }, [pokemon, search, typeFilter, sortKey, isAdmin, discovered])

  const visibleCount = pokemon.filter((p) => !p.cache || isAdmin || discovered.has(p.nom)).length
  const discoveredCount = pokemon.filter((p) => discovered.has(p.nom)).length
  const progress = visibleCount ? Math.round((discoveredCount / visibleCount) * 100) : 0

  // La fiche ouverte se déduit de l'adresse ; elle suit les rechargements de données.
  const selected = openNumero ? pokemon.find((p) => p.numero === openNumero) ?? null : null
  const selectedRevealed = selected && (isAdmin || discovered.has(selected.nom))

  // Centre la case de la fiche ouverte (après un scan, un lien ou une découverte)
  useEffect(() => {
    if (!openNumero) return
    const raf = requestAnimationFrame(() =>
      cellRefs.current.get(openNumero)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
    )
    return () => cancelAnimationFrame(raf)
  }, [openNumero])

  const ownedCount = selected ? roster.filter((r) => r.pokemon_nom === selected.nom).length : 0

  const askDiscovery = async (p: Pokemon) => {
    const yes = await confirm({
      title: 'As-tu découvert ce Pokémon ?',
      message: `Pokémon n° ${p.numero}. Réponds oui seulement si tu l'as vraiment rencontré en jeu.`,
      confirmLabel: 'Oui !',
      cancelLabel: 'Non',
    })
    if (!yes) return
    await onDiscover(p)
    openEntry(p)
  }

  const onPick = (p: Pokemon) => (isAdmin || discovered.has(p.nom) ? openEntry(p) : askDiscovery(p))

  const setCellRef = (numero: string) => (el: HTMLButtonElement | null) => {
    if (el) cellRefs.current.set(numero, el)
    else cellRefs.current.delete(numero)
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      {/* En-tête fixe : progression, recherche, tri */}
      <div className="shrink-0 px-4 pt-3 pb-2 flex flex-col gap-2.5 max-w-5xl w-full mx-auto">
        <div>
          <div className="flex items-baseline justify-between text-xs text-cream-secondary">
            <span>Progression du Pokédex</span>
            <span>
              <strong className="text-cream">{discoveredCount}</strong> / {visibleCount} découverts
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Pokémon découverts"
            aria-valuemin={0}
            aria-valuemax={visibleCount}
            aria-valuenow={discoveredCount}
            className="mt-1 h-2.5 rounded-full border-2 border-ink bg-night-2 overflow-hidden"
          >
            <div className="h-full bg-hp-green" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="flex gap-2">
          <SearchField
            value={search}
            onChange={setSearch}
            label="Rechercher un Pokémon"
            placeholder="Nom ou numéro…"
            className="flex-1 min-w-0"
          />
          {availableTypes.length > 0 && (
            <label className="shrink-0">
              <span className="sr-only">Filtrer par type</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="min-h-[44px] max-w-[8.5rem] px-2 rounded-[var(--radius-pixel)] bg-white/70 border-2 border-ink text-ink text-base"
              >
                <option value="">Tous types</option>
                {availableTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="flex gap-2 items-center justify-between">
          <FilterChips options={SORT_OPTIONS} value={sortKey} onChange={setSortKey} label="Trier par" />
          <IconButton
            label={layout === 'grid' ? 'Afficher en liste' : 'Afficher en grille'}
            tone="dark"
            onClick={() => setLayout((l) => (l === 'grid' ? 'list' : 'grid'))}
          >
            <span aria-hidden className="text-lg leading-none">
              {layout === 'grid' ? '☰' : '▦'}
            </span>
          </IconButton>
        </div>
      </div>

      {/* Grille défilante */}
      <div className="flex-1 overflow-y-auto px-4 pt-1">
        <div className="max-w-5xl mx-auto">
          {filteredPokemon.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                tone="dark"
                title="Aucun Pokémon trouvé"
                action={
                  search || typeFilter ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setSearch('')
                        setTypeFilter('')
                      }}
                    >
                      Effacer les filtres
                    </Button>
                  ) : undefined
                }
              >
                {search || typeFilter
                  ? 'La recherche ne porte que sur les Pokémon déjà découverts.'
                  : 'Le Pokédex est vide pour le moment.'}
              </EmptyState>
            </div>
          ) : layout === 'grid' ? (
            <ul className="grid gap-2.5" style={{ gridTemplateColumns: POKEDEX_GRID_COLS }}>
              {filteredPokemon.map((p) => {
                const isDiscovered = discovered.has(p.nom)
                const revealed = isAdmin || isDiscovered
                const owned = ownedNames.has(p.nom)
                const current = p.numero === openNumero
                return (
                  <li key={p.id}>
                    <button
                      ref={setCellRef(p.numero)}
                      onClick={() => onPick(p)}
                      aria-label={revealed ? `${p.nom}, n° ${p.numero}` : `Pokémon inconnu n° ${p.numero}`}
                      aria-current={current || undefined}
                      className="w-full flex flex-col items-center gap-1 group"
                    >
                      <span
                        className={`relative w-full aspect-square rounded-[var(--radius-pixel)] border-2 flex items-center justify-center overflow-hidden shadow-[var(--shadow-pixel-sm)] transition-transform group-hover:-translate-y-0.5 ${
                          revealed ? 'bg-cream' : 'bg-night-2 opacity-80'
                        } ${current ? 'border-select outline-3 outline-select' : 'border-ink'}`}
                      >
                        {revealed ? (
                          <DexThumb pokemon={p} dim={isAdmin && !isDiscovered} />
                        ) : (
                          <span aria-hidden className="text-tabbar-inactive text-2xl">
                            ?
                          </span>
                        )}
                        {owned && (
                          <span className="absolute top-1 right-1" title="Dans ton roster">
                            <PixelIcon src={NAV_ICON.equipe!} size={16} colored />
                          </span>
                        )}
                        {isAdmin && p.cache && (
                          <Tag tone="gm" className="absolute top-1 left-1">
                            Caché
                          </Tag>
                        )}
                      </span>
                      <span className="text-xs text-cream-secondary leading-tight text-center w-full truncate">
                        {revealed ? p.nom : `n° ${p.numero}`}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <ul className="flex flex-col gap-2">
              {filteredPokemon.map((p) => {
                const isDiscovered = discovered.has(p.nom)
                const revealed = isAdmin || isDiscovered
                const owned = ownedNames.has(p.nom)
                return (
                  <li key={p.id}>
                    <button
                      ref={setCellRef(p.numero)}
                      onClick={() => onPick(p)}
                      aria-current={p.numero === openNumero || undefined}
                      className={`w-full min-h-[56px] flex items-center gap-2.5 p-2 text-left rounded-[var(--radius-pixel)] border-2 border-ink shadow-[var(--shadow-pixel-sm)] ${
                        revealed ? 'bg-cream' : 'bg-night-2'
                      }`}
                    >
                      <span className="w-14 shrink-0 flex items-center justify-center">
                        {revealed ? (
                          <DexThumb pokemon={p} dim={isAdmin && !isDiscovered} small />
                        ) : (
                          <span aria-hidden className="text-tabbar-inactive text-xl">
                            ?
                          </span>
                        )}
                      </span>
                      <span className={`text-xs shrink-0 ${revealed ? 'text-ink-muted' : 'text-tabbar-inactive'}`}>
                        n° {p.numero}
                      </span>
                      <span
                        className={`flex-1 text-base font-bold truncate ${revealed ? 'text-ink' : 'text-tabbar-inactive'}`}
                      >
                        {revealed ? p.nom : '???'}
                      </span>
                      {isAdmin && p.cache && <Tag tone="gm">Caché</Tag>}
                      {owned && (
                        <span className="shrink-0" title="Dans ton roster">
                          <PixelIcon src={NAV_ICON.equipe!} size={18} colored />
                        </span>
                      )}
                      {revealed && <TypeBadge type={p.type} small />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {/* Scanner + découverte manuelle : l'action qui termine l'écran, épinglée en bas */}
          <BottomDock className="mt-3">
            <div className="flex gap-2">
              {canScan && (
                <Button
                  variant="primary"
                  size="lg"
                  block
                  icon={<PixelIcon src={PHOTO_ICON} size={22} alt="" colored />}
                  onClick={onScan}
                >
                  Scanner un Pokémon
                </Button>
              )}
              <Button
                size="lg"
                onClick={onManualDiscover}
                aria-label="Ajouter un Pokémon à la main"
                title="Ajouter un Pokémon à la main"
                block={!canScan}
              >
                {canScan ? '+' : '+ Ajouter un Pokémon'}
              </Button>
            </div>
          </BottomDock>
        </div>
      </div>

      {selected && selectedRevealed && (
        <PokemonDetailSheet
          context="pokedex"
          routed
          pokemon={selected}
          attacksByName={attacksByName}
          pokemonByName={pokemonByName}
          evolutionsByPokemonNom={evolutionsByPokemonNom}
          isAdmin={isAdmin}
          isDiscovered={discovered.has(selected.nom)}
          teamFull={teamFull}
          ownedCount={ownedCount}
          onAddToRoster={canAddToRoster ? () => onAddToRoster(selected) : undefined}
          onUndiscover={() => {
            onUndiscover(selected)
            navigate('/pokedex', { replace: true })
          }}
          onDiscover={() => onDiscover(selected)}
          onClose={() => goBack('/pokedex')}
        />
      )}
    </div>
  )
}
