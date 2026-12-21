import { useEffect, useRef, type ReactNode } from 'react'
import { NAV_ICON, CHAT_ICON } from '@/lib/icons'
import { PixelIcon } from '@/components/icons/PixelIcon'
import { PokedollarIcon } from '@/components/PokedollarIcon'
import { cx } from '@/ui'
import { linkClick, navigate } from './router'
import type { Player } from '@/types'

export type NavId = 'pokedex' | 'pokemon' | 'accueil' | 'sac' | 'carte'

export interface NavItem {
  id: NavId
  label: string
  path: string
  visible: boolean
}

/**
 * La barre du haut : retour (sur une sous-page) ou le voyant du Pokédex, le titre, puis les Pokédollars (→ Sac),
 * le chat et le dresseur (→ son menu).
 */
export function TopBar({
  title,
  back,
  player,
  pokedollars,
  pokedollarImageUrl,
  showWallet,
  chat,
  gm,
  onOpenMenu,
  onLogin,
  locked = false,
}: {
  title: string
  /** Une sous-page : la flèche ramène ici. */
  back?: string
  player: Player | null
  pokedollars: number
  pokedollarImageUrl?: string | null
  showWallet: boolean
  chat?: { unread: number } | null
  gm: boolean
  onOpenMenu: () => void
  onLogin: () => void
  /** Une partie en cours (app/activityLock.ts) : rien dans la barre ne doit la faire quitter. */
  locked?: boolean
}) {
  const h1 = useRef<HTMLHeadingElement>(null)
  // Après une navigation, le focus va au titre de la nouvelle page (pas au premier chargement). Comparé au titre
  // précédent plutôt qu'à un « premier rendu » : StrictMode joue les effets deux fois.
  const shownTitle = useRef(title)
  useEffect(() => {
    if (shownTitle.current === title) return
    shownTitle.current = title
    const active = document.activeElement
    if (active && active !== document.body && active.closest('[role="dialog"], input, textarea, select')) return
    h1.current?.focus({ preventScroll: true })
  }, [title])

  return (
    <header
      className="shrink-0 relative z-[var(--z-dock)] flex items-center gap-1.5 sm:gap-2 pl-3 sm:pl-2 pr-2 pb-2 bg-shell border-b-4 border-ink shadow-[0_4px_0_rgba(0,0,0,0.35)]"
      style={{ paddingTop: 'calc(0.5rem + var(--safe-top))' }}
    >
      {back && !locked ? (
        <a
          href={back}
          onClick={linkClick(back)}
          aria-label="Retour"
          className="w-[44px] h-[44px] shrink-0 flex items-center justify-center rounded-[var(--radius-pixel)] text-cream hover:bg-black/15"
        >
          <svg viewBox="0 0 16 16" className="w-6 h-6" fill="currentColor" aria-hidden>
            <path d="M6 3h2v2H6v2h8v2H6v2h2v2H6v-2H4V9H2V7h2V5h2V3Z" />
          </svg>
        </a>
      ) : (
        // Le voyant est décoratif : au téléphone, sa place revient au titre (« Mes Pokémon » ne doit pas être coupé)
        <span aria-hidden className="hidden sm:block ml-2 mr-1 w-5 h-5 rounded-full bg-[#7fd6ff] border-[3px] border-cream shadow-[0_0_6px_#7fd6ff] shrink-0" />
      )}
      <h1
        ref={h1}
        tabIndex={-1}
        // Sur deux lignes au besoin plutôt que coupé : « Pension Pokémon » doit se lire en entier sur un petit téléphone
        className="flex-1 min-w-0 text-base min-[400px]:text-lg sm:text-xl leading-[1.1] text-cream tracking-wide [text-shadow:2px_2px_0_rgba(0,0,0,0.35)] line-clamp-2 outline-none"
      >
        {title}
      </h1>
      {gm && !locked && (
        <a
          href="/mj"
          onClick={linkClick('/mj')}
          className="hidden sm:inline-flex items-center min-h-[36px] px-2 rounded-md bg-gold-pale border-2 border-ink text-ink text-xs font-bold"
        >
          Espace MJ
        </a>
      )}
      {showWallet && locked && (
        <span className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[44px] px-2 sm:px-2.5 rounded-full bg-black/25 border-2 border-ink text-gold text-sm font-bold tabular-nums">
          <PokedollarIcon imageUrl={pokedollarImageUrl} size={18} />
          {pokedollars.toLocaleString('fr-FR')}
          <span className="sr-only"> Pokédollars</span>
        </span>
      )}
      {showWallet && !locked && (
        <a
          href="/sac"
          onClick={linkClick('/sac')}
          className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[44px] px-2 sm:px-2.5 rounded-full bg-black/25 border-2 border-ink text-gold text-sm font-bold tabular-nums"
        >
          <PokedollarIcon imageUrl={pokedollarImageUrl} size={18} />
          {pokedollars.toLocaleString('fr-FR')}
          <span className="sr-only"> Pokédollars, ouvrir le sac</span>
        </a>
      )}
      {chat && !locked && (
        <a
          href="/chat"
          onClick={linkClick('/chat')}
          aria-label={chat.unread > 0 ? `Chat, ${chat.unread} nouveaux messages` : 'Chat'}
          className="relative w-[44px] h-[44px] shrink-0 flex items-center justify-center rounded-[var(--radius-pixel)] hover:bg-black/15"
        >
          <img src={CHAT_ICON} alt="" className="pixelated w-7 h-7 object-contain" />
          {chat.unread > 0 && (
            <span className="absolute top-0 right-0 min-w-[22px] h-[22px] px-1 rounded-full bg-gold border-2 border-ink text-ink text-xs font-bold flex items-center justify-center tabular-nums">
              {chat.unread > 9 ? '9+' : chat.unread}
            </span>
          )}
        </a>
      )}
      {locked ? null : player ? (
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={`Menu de ${player.name}`}
          className="w-[44px] h-[44px] shrink-0 rounded-full overflow-hidden border-[3px] border-ink shadow-[var(--shadow-pixel-sm)]"
          style={{ backgroundColor: player.color }}
        >
          {player.image_url ? (
            <img src={player.image_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-white font-bold text-lg">{player.name.slice(0, 1)}</span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={onLogin}
          className="min-h-[44px] px-3 rounded-[var(--radius-pixel)] bg-cream border-2 border-ink text-ink text-sm font-bold"
        >
          Se connecter
        </button>
      )}
      {!player && !locked && (
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Menu"
          className="w-[44px] h-[44px] shrink-0 flex items-center justify-center rounded-[var(--radius-pixel)] text-cream hover:bg-black/15"
        >
          <svg viewBox="0 0 16 16" className="w-6 h-6" fill="currentColor" aria-hidden>
            <path d="M2 3h12v2H2V3Zm0 4h12v2H2V7Zm0 4h12v2H2v-2Z" />
          </svg>
        </button>
      )}
    </header>
  )
}

const FALLBACK: Record<NavId, string> = { pokedex: '📖', pokemon: '🐾', accueil: '🏠', sac: '🎒', carte: '🗺️' }

function NavIcon({ id, size }: { id: NavId; size: number }) {
  const src = NAV_ICON[id === 'pokemon' ? 'equipe' : id]
  return src ? <PixelIcon src={src} size={size} colored /> : <span aria-hidden>{FALLBACK[id]}</span>
}

/** Les cinq endroits du joueur : une barre en bas au téléphone, un rail à gauche dès 768 px. Jamais plus de cinq. */
export function NavBar({ items, active, variant }: { items: NavItem[]; active: NavId | null; variant: 'bottom' | 'side' }) {
  const visible = items.filter((i) => i.visible)
  if (variant === 'side') {
    return (
      <nav aria-label="Navigation principale" className="shrink-0 hidden md:flex flex-col w-24 bg-tabbar-bg border-r-4 border-ink py-2 overflow-y-auto">
        {visible.map((t) => (
          <NavLink key={t.id} item={t} active={active === t.id} side />
        ))}
      </nav>
    )
  }
  return (
    <nav aria-label="Navigation principale" className="shrink-0 flex md:hidden bg-tabbar-bg border-t-4 border-ink pb-safe">
      {visible.map((t) => (
        <NavLink key={t.id} item={t} active={active === t.id} />
      ))}
    </nav>
  )
}

function NavLink({ item, active, side }: { item: NavItem; active: boolean; side?: boolean }) {
  return (
    <a
      href={item.path}
      onClick={linkClick(item.path)}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'flex flex-col items-center justify-center gap-0.5 transition-colors',
        side ? 'py-3 border-l-[3px]' : 'flex-1 min-w-0 min-h-[60px] py-1.5 border-t-[3px]',
        active ? 'border-shell bg-white/5 text-cream' : 'border-transparent text-cream-secondary hover:text-cream',
      )}
    >
      <NavIcon id={item.id} size={side ? 28 : 26} />
      <span className={cx('leading-none', side ? 'text-xs' : 'text-xs')}>{item.label}</span>
    </a>
  )
}

/** Une ligne du menu du dresseur. */
export function MenuRow({ icon, label, hint, onClick, href, tone }: { icon?: ReactNode; label: string; hint?: string; onClick?: () => void; href?: string; tone?: 'gm' | 'danger' }) {
  const cls = cx(
    'w-full flex items-center gap-3 min-h-[52px] px-4 text-left hover:bg-black/5 border-b-2 border-rule last:border-b-0',
    tone === 'gm' && 'text-gm-ink',
    tone === 'danger' && 'text-danger',
  )
  const body = (
    <>
      {icon && <span className="w-7 flex justify-center shrink-0">{icon}</span>}
      <span className="flex-1 min-w-0">
        <span className="block text-base font-bold leading-tight">{label}</span>
        {hint && <span className="block text-xs text-ink-muted leading-tight">{hint}</span>}
      </span>
    </>
  )
  if (href)
    return (
      <a
        href={href}
        className={cls}
        onClick={(e) => {
          e.preventDefault()
          onClick?.()
          navigate(href)
        }}
      >
        {body}
      </a>
    )
  return (
    <button type="button" className={cls} onClick={onClick}>
      {body}
    </button>
  )
}
