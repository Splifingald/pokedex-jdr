import { lazy, Suspense, useState, type ComponentType, type ReactNode } from 'react'
import type { Attack, Player, Pokemon } from '@/types'
import { NAV_ICON } from '@/lib/icons'
import { PixelIcon } from '@/components/icons/PixelIcon'
import { cx, LoadingBlock, Sheet } from '@/ui'
import { linkClick, navigate } from './router'
import { usePageTitle } from './pageTitle'

// Chaque panneau est chargé à la demande : l'espace MJ ne pèse rien pour les joueurs.
const named = <K extends string>(load: () => Promise<Record<K, ComponentType<never>>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] as ComponentType<Record<string, unknown>> })))

const CampagneTab = named(() => import('@/components/campaign/CampagneTab'), 'CampagneTab')
const RencontresTab = named(() => import('@/components/RencontresTab'), 'RencontresTab')
const AdminOnlinePanel = named(() => import('@/components/AdminOnlinePanel'), 'AdminOnlinePanel')
const AdminPlayersPanel = named(() => import('@/components/AdminPlayersPanel'), 'AdminPlayersPanel')
const AdminAttacksPanel = named(() => import('@/components/AdminAttacksPanel'), 'AdminAttacksPanel')
const TypeChartTab = named(() => import('@/components/TypeChartTab'), 'TypeChartTab')
const AdminPanel = named(() => import('@/components/AdminPanel'), 'AdminPanel')
const AdminParametersPanel = named(() => import('@/components/AdminParametersPanel'), 'AdminParametersPanel')
const AdminGiftingPanel = named(() => import('@/components/AdminGiftingPanel'), 'AdminGiftingPanel')
const AdminChatPanel = named(() => import('@/components/AdminChatPanel'), 'AdminChatPanel')
const AdminHistoryPanel = named(() => import('@/components/AdminHistoryPanel'), 'AdminHistoryPanel')
const AdminCasinoPanel = named(() => import('@/components/AdminCasinoPanel'), 'AdminCasinoPanel')
const AdminMinigamesEconomyPanel = named(() => import('@/components/AdminMinigamesEconomyPanel'), 'AdminMinigamesEconomyPanel')
const AdminMagikarpPanel = named(() => import('@/components/AdminMagikarpPanel'), 'AdminMagikarpPanel')
const AdminMiningPanel = named(() => import('@/components/AdminMiningPanel'), 'AdminMiningPanel')
const AdminPensionPanel = named(() => import('@/components/AdminPensionPanel'), 'AdminPensionPanel')
const AdminSafariPanel = named(() => import('@/components/AdminSafariPanel'), 'AdminSafariPanel')
const AdminCombatAbilitiesPanel = named(() => import('@/components/AdminCombatAbilitiesPanel'), 'AdminCombatAbilitiesPanel')
const AdminAutoBattleTalentsPanel = named(() => import('@/components/AdminAutoBattleTalentsPanel'), 'AdminAutoBattleTalentsPanel')
const AdminAutoBattleWeathersPanel = named(() => import('@/components/AdminAutoBattleWeathersPanel'), 'AdminAutoBattleWeathersPanel')
const AdminAutoBattlePanel = named(() => import('@/components/AdminAutoBattlePanel'), 'AdminAutoBattlePanel')
const AdminPvpPanel = named(() => import('@/components/AdminPvpPanel'), 'AdminPvpPanel')

interface Ctx {
  pokemonByName: Map<string, Pokemon>
  attacksByName: Map<string, Attack>
  onImportSuccess: () => void
}

interface Section {
  id: string
  label: string
  hint: string
  icon?: string
  /** Le panneau prend toute la hauteur et défile lui-même (journal, rencontres, types). */
  full?: boolean
  render: (c: Ctx) => ReactNode
}

/** L'espace MJ, en groupes (docs/UI-GUIDELINES.md §6) : la séance d'abord, puis la référence, le jeu, les activités. */
const GM_GROUPS: { title: string; sections: Section[] }[] = [
  {
    title: 'Séance',
    sections: [
      { id: 'journal', label: 'Journal de campagne', hint: 'Chapitres, séances, notes', icon: NAV_ICON.campagne, full: true, render: (c) => <CampagneTab pokemonByName={c.pokemonByName} attacksByName={c.attacksByName} /> },
      { id: 'rencontres', label: 'Rencontres', hint: 'Tables de rencontre par lieu', icon: NAV_ICON.rencontres, full: true, render: (c) => <RencontresTab pokemonByName={c.pokemonByName} attacksByName={c.attacksByName} isAdmin /> },
      { id: 'ecran', label: 'Écran partagé', hint: 'Mode En ligne, plateau de bataille', render: () => <ScreenSection /> },
      { id: 'joueurs', label: 'Joueurs', hint: 'Fiches, niveaux, PNJ', render: () => <AdminPlayersPanel /> },
    ],
  },
  {
    title: 'Référence',
    sections: [
      { id: 'capacites', label: 'Capacités', hint: 'Toutes les attaques', icon: NAV_ICON.attaques, render: () => <AdminAttacksPanel /> },
      { id: 'types', label: 'Table des types', hint: 'Forces et faiblesses', icon: NAV_ICON.types, full: true, render: () => <TypeChartTab /> },
      { id: 'import', label: 'Import CSV', hint: 'Pokédex, objets, capacités', render: (c) => <AdminPanel onImportSuccess={c.onImportSuccess} /> },
    ],
  },
  {
    title: 'Jeu',
    sections: [
      { id: 'parametres', label: 'Paramètres', hint: 'Interrupteurs, images, règles', icon: NAV_ICON.admin, render: () => <AdminParametersPanel /> },
      { id: 'cadeaux', label: 'Cadeaux Pokémon', hint: 'Coffres et minuteurs', render: () => <AdminGiftingPanel /> },
      { id: 'chat', label: 'Chat', hint: 'Modération', render: () => <AdminChatPanel /> },
      { id: 'historique', label: 'Historique', hint: 'Ce qui s’est passé', render: () => <AdminHistoryPanel /> },
    ],
  },
  {
    title: 'Activités',
    sections: [
      { id: 'casino', label: 'Casino', hint: 'Machines et dés', render: () => <AdminCasinoPanel /> },
      { id: 'magikarp', label: 'Mini-jeux', hint: 'Magikarp et tickets', render: () => (<div className="flex flex-col gap-4"><AdminMinigamesEconomyPanel /><AdminMagikarpPanel /></div>) },
      { id: 'fouille', label: 'Fouille', hint: 'Grilles et objets', render: () => <AdminMiningPanel /> },
      { id: 'pension', label: 'Pension', hint: 'Groupes, œufs, XP', render: () => <AdminPensionPanel /> },
      { id: 'safari', label: 'Safari', hint: 'Zones, baies, tirages', render: () => <AdminSafariPanel /> },
      { id: 'combat', label: 'Combat auto (JcE)', hint: 'Variantes, niveaux, économie', render: () => <AdminAutoBattlePanel /> },
      { id: 'capacites-combat', label: 'Capacités de combat', hint: 'Effets en combat', render: () => <AdminCombatAbilitiesPanel /> },
      { id: 'talents', label: 'Talents', hint: 'Talents en combat', render: () => <AdminAutoBattleTalentsPanel /> },
      { id: 'meteo', label: 'Météo', hint: 'Effets de météo', render: () => <AdminAutoBattleWeathersPanel /> },
      { id: 'pvp', label: 'Combat JcJ', hint: 'Défis entre joueurs', render: () => <AdminPvpPanel /> },
    ],
  },
]

const ALL = GM_GROUPS.flatMap((g) => g.sections)

function ScreenSection() {
  return (
    <div className="flex flex-col gap-4">
      <a
        href="/display"
        target="pokedex-online"
        className="self-start inline-flex items-center gap-2 min-h-[48px] px-4 rounded-[var(--radius-pixel)] border-2 border-ink bg-gold text-ink font-bold shadow-[var(--shadow-pixel-sm)]"
      >
        Ouvrir l'écran partagé ↗
      </a>
      <AdminOnlinePanel />
    </div>
  )
}

/**
 * L'espace MJ (`/mj/<section>`) : une coquille à part, dorée, avec son rail groupé sur PC et une liste des
 * sections au téléphone. Jamais d'onglets mêlés à ceux des joueurs.
 */
export function GmSpace({
  section,
  player,
  pokemonByName,
  attacksByName,
  onImportSuccess,
  onOpenMenu,
}: {
  section?: string
  sub?: string
  player: Player | null
  pokemonByName: Map<string, Pokemon>
  attacksByName: Map<string, Attack>
  onImportSuccess: () => void
  onOpenMenu: () => void
}) {
  const current = ALL.find((s) => s.id === section) ?? ALL[0]
  const [showSections, setShowSections] = useState(false)
  usePageTitle(`${current.label} · MJ`)
  const ctx: Ctx = { pokemonByName, attacksByName, onImportSuccess }

  return (
    <div className="flex flex-col h-full bg-app-bg">
      <header
        className="shrink-0 flex items-center gap-2 pl-2 pr-2 pb-2 bg-[#3a2f0c] border-b-4 border-gm"
        style={{ paddingTop: 'calc(0.5rem + var(--safe-top))' }}
      >
        <a
          href="/"
          onClick={linkClick('/')}
          className="inline-flex items-center gap-1 min-h-[44px] px-2 rounded-[var(--radius-pixel)] text-gold-pale hover:bg-black/20 text-sm font-bold"
        >
          <svg viewBox="0 0 16 16" className="w-5 h-5" fill="currentColor" aria-hidden>
            <path d="M7 3h2v2H7v2h7v2H7v2h2v2H7v-2H5V9H3V7h2V5h2V3Z" />
          </svg>
          <span className="hidden sm:inline">Retour au jeu</span>
          <span className="sm:hidden">Jeu</span>
        </a>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gold tracking-widest uppercase leading-none">Espace MJ</p>
          <h1 className="text-lg sm:text-xl text-cream truncate leading-tight">{current.label}</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowSections(true)}
          className="md:hidden min-h-[44px] px-3 rounded-[var(--radius-pixel)] bg-gold-pale border-2 border-ink text-ink text-sm font-bold"
        >
          Sections
        </button>
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={player ? `Menu de ${player.name}` : 'Menu'}
          className="w-[44px] h-[44px] shrink-0 rounded-full overflow-hidden border-[3px] border-ink bg-cream-secondary text-ink font-bold"
          style={player ? { backgroundColor: player.color } : undefined}
        >
          {player?.image_url ? <img src={player.image_url} alt="" className="w-full h-full object-cover" /> : (player?.name.slice(0, 1) ?? '☰')}
        </button>
      </header>

      <div className="flex flex-1 min-h-0">
        <nav aria-label="Sections de l'espace MJ" className="hidden md:block w-60 shrink-0 overflow-y-auto bg-tabbar-bg border-r-4 border-ink py-3">
          <SectionList currentId={current.id} />
        </nav>
        <main id="contenu" className={cx('flex-1 min-w-0 flex flex-col', current.full ? 'overflow-hidden' : 'overflow-y-auto')}>
          <Suspense fallback={<div className="p-4"><LoadingBlock tone="dark" /></div>}>
            {current.full ? current.render(ctx) : <div className="p-4 max-w-5xl w-full mx-auto">{current.render(ctx)}</div>}
          </Suspense>
        </main>
      </div>

      {showSections && (
        <Sheet title="Sections de l'espace MJ" onClose={() => setShowSections(false)}>
          <div className="bg-tabbar-bg py-2">
            <SectionList currentId={current.id} onPick={() => setShowSections(false)} />
          </div>
        </Sheet>
      )}
    </div>
  )
}

function SectionList({ currentId, onPick }: { currentId: string; onPick?: () => void }) {
  return (
    <>
      {GM_GROUPS.map((g) => (
        <div key={g.title} className="mb-3">
          <h2 className="px-4 pb-1 text-xs tracking-widest uppercase text-gold">{g.title}</h2>
          <ul>
            {g.sections.map((s) => {
              const on = s.id === currentId
              const href = `/mj/${s.id}`
              return (
                <li key={s.id}>
                  <a
                    href={href}
                    aria-current={on ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      onPick?.()
                      navigate(href)
                    }}
                    className={cx(
                      'flex items-center gap-2 min-h-[48px] px-4 border-l-[3px]',
                      on ? 'border-gold bg-white/10 text-cream' : 'border-transparent text-cream-secondary hover:text-cream hover:bg-white/5',
                    )}
                  >
                    <span className="w-6 flex justify-center shrink-0">
                      {s.icon ? <PixelIcon src={s.icon} size={20} colored /> : <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-current" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold leading-tight">{s.label}</span>
                      <span className="block text-xs opacity-75 leading-tight truncate">{s.hint}</span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </>
  )
}
