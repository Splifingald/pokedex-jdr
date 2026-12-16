import { useEffect, useState, useSyncExternalStore } from 'react'
import iconSheet from '@/assets/pokemon-icons.png'
import {
  currentHostIndex,
  hostFailed,
  ICON_COLS,
  ICON_H,
  ICON_W,
  iconIndex,
  nationalDex,
  onHostChange,
  SPRITE_HOSTS,
  SPRITE_PATIENCE_MS,
  spriteUrl,
} from '@/lib/sprites'
import { cx } from './cx'

interface SpriteSubject {
  numero?: string | null
  nom?: string
  image_miniature?: string | null
}

function useHostIndex() {
  return useSyncExternalStore(onHostChange, () => currentHostIndex(), () => 0)
}

/**
 * Un Pokémon qui est le sujet de l'écran (fiche, équipe, scène) : son sprite animé de Pokédice, puis de Showdown,
 * puis l'image du Pokédex, puis « ? ». `silhouette` pour un Pokémon pas encore découvert.
 */
export function PokemonSprite({
  pokemon,
  size = 96,
  silhouette,
  shiny,
  className,
  alt,
  animated = true,
}: {
  pokemon: SpriteSubject | null | undefined
  size?: number
  silhouette?: boolean
  shiny?: boolean
  className?: string
  /** Vide par défaut : le nom est en général écrit à côté. */
  alt?: string
  /** `false` : l'image du Pokédex même si un sprite animé existe (sa propre illustration). */
  animated?: boolean
}) {
  const dex = animated ? nationalDex(pokemon?.numero) : null
  const first = useHostIndex()
  // Sources essayées pour CE Pokémon : on avance d'un cran à chaque échec ; tout repart de zéro quand le Pokémon
  // change (comparé pendant le rendu plutôt que dans un effet, pour ne pas afficher un rendu périmé).
  const subject = `${dex}|${pokemon?.image_miniature ?? ''}|${shiny ? 1 : 0}`
  const [try_, setTry] = useState({ subject, step: 0, loaded: false })
  if (try_.subject !== subject) setTry({ subject, step: 0, loaded: false })
  const step = try_.subject === subject ? try_.step : 0
  const loaded = try_.subject === subject && try_.loaded
  const setStep = (f: (s: number) => number) => setTry((t) => ({ ...t, step: f(t.step), loaded: false }))
  const setLoaded = (v: boolean) => setTry((t) => ({ ...t, loaded: v }))
  const hostIndex = first + step
  const url =
    dex !== null && hostIndex < SPRITE_HOSTS.length
      ? spriteUrl(dex, SPRITE_HOSTS[hostIndex], shiny)
      : pokemon?.image_miniature || null
  const remote = dex !== null && hostIndex < SPRITE_HOSTS.length

  // Une source qui tarde plus de 4 s compte comme un échec (et envoie tout le monde à la suivante).
  useEffect(() => {
    if (!remote || loaded) return
    const t = window.setTimeout(() => {
      hostFailed(hostIndex)
      setTry((t) => ({ ...t, step: t.step + 1 }))
    }, SPRITE_PATIENCE_MS)
    return () => clearTimeout(t)
  }, [remote, loaded, hostIndex])

  const box = { width: size, height: size }
  if (!url) {
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        style={box}
        className={cx('inline-flex items-center justify-center text-ink/40 font-bold shrink-0', className)}
      >
        <span style={{ fontSize: size * 0.45 }}>?</span>
      </span>
    )
  }
  return (
    <img
      src={url}
      alt={alt ?? ''}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (remote) hostFailed(hostIndex)
        setStep((s) => s + 1)
      }}
      style={{ ...box, filter: silhouette ? 'brightness(0) opacity(0.55)' : undefined }}
      className={cx('object-contain shrink-0 select-none', remote && 'pixelated', className)}
    />
  )
}

/**
 * Un Pokémon dans une grille ou une liste : son icône de menu, tirée de l'atlas (une seule requête pour tout le
 * Pokédex). Les créations du MJ, sans numéro national, gardent leur image réduite.
 */
export function PokemonIcon({
  pokemon,
  scale = 1.5,
  silhouette,
  className,
  alt,
}: {
  pokemon: SpriteSubject | null | undefined
  scale?: number
  silhouette?: boolean
  className?: string
  alt?: string
}) {
  const dex = nationalDex(pokemon?.numero)
  const cell = dex !== null ? iconIndex(dex) : null
  const w = ICON_W * scale
  const h = ICON_H * scale
  if (cell === null) {
    return (
      <PokemonSprite
        pokemon={pokemon}
        size={h}
        silhouette={silhouette}
        alt={alt}
        animated={false}
        className={className}
      />
    )
  }
  const x = (cell % ICON_COLS) * ICON_W * scale
  const y = Math.floor(cell / ICON_COLS) * ICON_H * scale
  return (
    <span
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cx('inline-block shrink-0 pixelated', className)}
      style={{
        width: w,
        height: h,
        backgroundImage: `url(${iconSheet})`,
        backgroundPosition: `-${x}px -${y}px`,
        backgroundSize: `${480 * scale}px auto`,
        imageRendering: 'pixelated',
        filter: silhouette ? 'brightness(0) opacity(0.55)' : undefined,
      }}
    />
  )
}
