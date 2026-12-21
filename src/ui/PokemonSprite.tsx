import type { ReactNode } from 'react'
import iconSheet from '@/assets/pokemon-icons.png'
import { ICON_COLS, ICON_H, ICON_W, iconIndex, nationalDex } from '@/lib/sprites'
import { cx } from './cx'
import { useSpriteSource, type SpriteSubject } from './useSpriteSource'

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
  fill,
  fallback,
  paddedClassName,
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
  /** Remplit la boîte du parent (100 % × 100 %) au lieu d'une taille fixe. */
  fill?: boolean
  /** Ce qui s'affiche quand aucune image n'existe (sinon « ? »). */
  fallback?: ReactNode
  /**
   * Classes appliquées seulement à l'image du Pokédex (repli), dont le Pokémon est petit au milieu d'une toile de
   * 96 px : un `scale-…` qui la grossit rognerait un sprite animé, lui détouré au plus près.
   */
  paddedClassName?: string
}) {
  const { url, remote, onLoad, onError } = useSpriteSource(pokemon, { animated, shiny })

  const box = fill ? { width: '100%', height: '100%' } : { width: size, height: size }
  if (!url) {
    if (fallback !== undefined) return <>{fallback}</>
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        style={box}
        className={cx('inline-flex items-center justify-center text-ink/40 font-bold shrink-0', className)}
      >
        <span style={{ fontSize: fill ? '2rem' : size * 0.45 }}>?</span>
      </span>
    )
  }
  return (
    <img
      src={url}
      alt={alt ?? ''}
      width={fill ? undefined : size}
      height={fill ? undefined : size}
      loading="lazy"
      decoding="async"
      draggable={false}
      onLoad={onLoad}
      onError={onError}
      style={{ ...box, filter: silhouette ? 'brightness(0) opacity(0.55)' : undefined }}
      className={cx('object-contain shrink-0 select-none', remote && 'pixelated', !remote && paddedClassName, className)}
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
