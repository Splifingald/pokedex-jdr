import type { PlayerPokemon, Player, AdminParameters } from '@/types'
import {
  BALL_SAFARI_ITEM_NAME,
  BERRY_SAFARI_ITEM_NAME,
  TICKET_AUTOBATTLE_ITEM_NAME,
  TICKET_CASINO_ITEM_NAME,
  TICKET_MINING_ITEM_NAME,
  TICKET_TREMPETTE_ITEM_NAME,
} from '@/types'
import type { usePlayerItems } from '@/hooks/usePlayerItems'
import { useMinigamesConfig } from '@/hooks/useMinigamesConfig'
import { useCasinoConfig } from '@/hooks/useCasinoConfig'
import { useMiningConfig } from '@/hooks/useMiningConfig'
import { useAutoBattleConfig } from '@/hooks/useAutoBattleConfig'
import { useSafariConfig } from '@/hooks/useSafariConfig'
import { usePensionConfig } from '@/hooks/usePensionConfig'
import { useMinigamesPlayerState } from '@/hooks/useMinigamesPlayerState'
import { useCasinoPlayerState } from '@/hooks/useCasinoPlayerState'
import { useMiningPlayerState } from '@/hooks/useMiningPlayerState'
import { useAutoBattlePlayerState } from '@/hooks/useAutoBattlePlayerState'
import { useSafariPlayerState } from '@/hooks/useSafariPlayerState'
import { useTicketRegen, useSafariTicketRegen } from '@/hooks/useTicketRegen'
import { hasAnyMinigameAvailable } from '@/lib/magikarpGame'
import { featureOpen } from '@/lib/features'
import {
  AUTOBATTLE_ICON,
  CASINO_MASCOT_ICON,
  MINIGAMES_ICON,
  MINING_ICON,
  PENSION_ICON,
  PVP_ICON,
  SAFARI_ICON,
} from '@/lib/icons'

export type ActivityId = 'mini-jeux' | 'casino' | 'fouille' | 'pension' | 'safari' | 'combat' | 'pvp'

export interface Activity {
  id: ActivityId
  name: string
  icon: string
  /** La teinte de la pastille de l'icône (dégradé de la carte). */
  tint: string
  /** Une ligne d'état vivante : « 3 tickets », « 2 en pension ». */
  status: string
  /** Quelque chose attend le joueur (tickets au plein, œuf prêt) : la carte porte l'or. */
  ready: boolean
  /** Réservé au MJ pour l'instant (« MJ seul ») : la carte le dit. */
  gmOnly: boolean
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`

/**
 * Les activités ouvertes à ce joueur, avec leur état. Fait aussi tourner, en tâche de fond et sur tous les écrans,
 * la régénération des tickets (avant, elle ne vivait que sur l'accueil).
 */
export function useActivities({
  player,
  isGm,
  parameters,
  roster,
  playerItems,
}: {
  player: Player | null
  isGm: boolean
  parameters: AdminParameters
  roster: PlayerPokemon[]
  playerItems: ReturnType<typeof usePlayerItems>
}): Activity[] {
  const pid = player?.id ?? null
  const { config: minigames } = useMinigamesConfig()
  const { config: casino } = useCasinoConfig()
  const { config: mining } = useMiningConfig()
  const { config: autoBattle } = useAutoBattleConfig()
  const { config: safari } = useSafariConfig()
  const { config: pension } = usePensionConfig()
  const mgState = useMinigamesPlayerState(pid)
  const casState = useCasinoPlayerState(pid)
  const minState = useMiningPlayerState(pid)
  const abState = useAutoBattlePlayerState(pid)
  const safState = useSafariPlayerState(pid)

  const count = (name: string) => playerItems.inventory.find((r) => r.item_nom === name)?.quantity ?? 0
  const open = (key: Parameters<typeof featureOpen>[1]) => !!player && featureOpen(parameters, key, isGm)
  const gmOnly = (key: Parameters<typeof featureOpen>[1]) => parameters.feature_audience?.[key] === 'admin'

  const mgTickets = count(TICKET_TREMPETTE_ITEM_NAME)
  const casTickets = count(TICKET_CASINO_ITEM_NAME)
  const minTickets = count(TICKET_MINING_ITEM_NAME)
  const abTickets = count(TICKET_AUTOBATTLE_ITEM_NAME)
  const berries = count(BERRY_SAFARI_ITEM_NAME)
  const balls = count(BALL_SAFARI_ITEM_NAME)
  const casinoOn = !!player && (casino.slots_enabled || casino.dice_enabled)
  const mgOn = open('minijeux') && hasAnyMinigameAvailable(minigames, roster)

  useTicketRegen(mgOn && !!mgState.state, pid ?? 0, TICKET_TREMPETTE_ITEM_NAME, mgTickets,
    mgState.state?.next_ticket_at ?? null, minigames, playerItems, mgState.updateState)
  useTicketRegen(casinoOn && !!casState.state, pid ?? 0, TICKET_CASINO_ITEM_NAME, casTickets,
    casState.state?.next_ticket_at ?? null, casino, playerItems, casState.updateState)
  useTicketRegen(open('mining') && !!minState.state, pid ?? 0, TICKET_MINING_ITEM_NAME, minTickets,
    minState.state?.next_ticket_at ?? null, mining, playerItems, minState.updateState)
  useTicketRegen(open('autobattle') && !!abState.state, pid ?? 0, TICKET_AUTOBATTLE_ITEM_NAME, abTickets,
    abState.state?.next_ticket_at ?? null, autoBattle, playerItems, abState.updateState)
  useSafariTicketRegen(open('safari') && !!safState.state, pid ?? 0, BERRY_SAFARI_ITEM_NAME, BALL_SAFARI_ITEM_NAME,
    berries, balls, safState.state?.next_berry_at ?? null, safState.state?.next_ball_at ?? null, safari, playerItems,
    safState.updateState)

  const tickets = (n: number, max: number) => ({
    status: n > 0 ? plural(n, 'ticket') : 'Plus de ticket pour l’instant',
    ready: max > 0 && n >= max,
  })
  const inDaycare = roster.filter((r) => r.in_daycare)
  const eggsWaiting = roster.filter((r) => !r.egg_reveal_seen).length

  const list: (Activity | false)[] = [
    mgOn && { id: 'mini-jeux', name: 'Mini-jeux', icon: MINIGAMES_ICON, tint: 'from-[#2f8fd6] to-[#0f3f7a]', ...tickets(mgTickets, minigames.ticket_max), gmOnly: gmOnly('minijeux') },
    casinoOn && { id: 'casino', name: 'Casino', icon: CASINO_MASCOT_ICON, tint: 'from-[#e0293f] to-[#7a0f1f]', ...tickets(casTickets, casino.ticket_max), gmOnly: false },
    open('mining') && { id: 'fouille', name: 'Fouille', icon: MINING_ICON, tint: 'from-[#c98a3e] to-[#6b4a1f]', ...tickets(minTickets, mining.ticket_max), gmOnly: gmOnly('mining') },
    open('pension') && {
      id: 'pension',
      name: pension.nom || 'Pension Pokémon',
      icon: PENSION_ICON,
      tint: 'from-[#7ec98f] to-[#2f6b3f]',
      status: eggsWaiting > 0 ? (eggsWaiting > 1 ? `${eggsWaiting} œufs à découvrir !` : 'Un œuf à découvrir !') : inDaycare.length > 0 ? `${inDaycare.length} en pension` : 'Personne en pension',
      ready: eggsWaiting > 0,
      gmOnly: gmOnly('pension'),
    },
    open('safari') && { id: 'safari', name: safari.nom || 'Safari', icon: SAFARI_ICON, tint: 'from-[#e0a83e] to-[#8a5a1f]', status: `${plural(balls, 'Safari Ball')} · ${plural(berries, 'baie')}`, ready: false, gmOnly: gmOnly('safari') },
    open('autobattle') && { id: 'combat', name: 'Combat auto', icon: AUTOBATTLE_ICON, tint: 'from-[#8a3ee0] to-[#3f0f7a]', ...tickets(abTickets, autoBattle.ticket_max), gmOnly: gmOnly('autobattle') },
    open('pvp') && { id: 'pvp', name: 'Défi PvP', icon: PVP_ICON, tint: 'from-[#e03e8a] to-[#7a0f4a]', status: 'Défie les autres dresseurs', ready: false, gmOnly: gmOnly('pvp') },
  ]
  return list.filter((a): a is Activity => !!a)
}

export const ACTIVITY_TITLES: Record<string, string> = {
  'mini-jeux': 'Mini-jeux',
  casino: 'Casino',
  fouille: 'Fouille',
  pension: 'Pension',
  safari: 'Safari',
  combat: 'Combat auto',
  pvp: 'Défi PvP',
}
