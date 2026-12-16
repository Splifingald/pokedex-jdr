import type { GiftTimerUnit } from '../types'
import { useMinigamesConfig } from '../hooks/useMinigamesConfig'
import { NumberInput } from './NumberInput'

export function AdminMinigamesEconomyPanel() {
  const { config, loading, updateConfig } = useMinigamesConfig()

  if (loading) {
    return (
      <div className="bg-cream border-[3px] border-gm rounded-[var(--radius-pixel)] shadow-[var(--shadow-pixel)] w-full p-6">
        <p className="text-ink-muted-2 text-sm">Chargement…</p>
      </div>
    )
  }

  return (
    <div className="bg-cream border-[3px] border-gm rounded-[var(--radius-pixel)] shadow-[var(--shadow-pixel)] w-full p-6">
      <div className="flex items-center gap-2 mb-5">
        <span className="text-2xl">🎣</span>
        <h3 className="text-gm-ink text-lg font-bold">Économie Mini-Jeux (Ticket Trempette)</h3>
      </div>

      <div className="flex flex-col gap-3">
        <label className="block">
          <span className="text-ink-muted-2 text-sm block mb-1">Tickets max en inventaire</span>
          <NumberInput
            min={1}
            fallback={config.ticket_max}
            value={config.ticket_max}
            onCommit={(v) => updateConfig({ ticket_max: Math.max(1, v) })}
            className="w-full bg-white border-2 border-ink rounded px-3 py-2 text-ink text-sm outline-none"
          />
        </label>
        <div className="flex gap-3">
          <label className="block flex-1">
            <span className="text-ink-muted-2 text-sm block mb-1">Temps entre 2 tickets gratuits</span>
            <NumberInput
              min={0}
              fallback={config.ticket_regen_amount}
              value={config.ticket_regen_amount}
              onCommit={(v) => updateConfig({ ticket_regen_amount: Math.max(0, v) })}
              className="w-full bg-white border-2 border-ink rounded px-3 py-2 text-ink text-sm outline-none"
            />
          </label>
          <label className="block flex-1">
            <span className="text-ink-muted-2 text-sm block mb-1">Unité</span>
            <select
              value={config.ticket_regen_unit}
              onChange={(e) => updateConfig({ ticket_regen_unit: e.target.value as GiftTimerUnit })}
              className="w-full bg-white border-2 border-ink rounded px-3 py-2 text-ink text-sm outline-none"
            >
              <option value="hours">Heures</option>
              <option value="minutes">Minutes</option>
            </select>
          </label>
        </div>
        <div className="flex gap-3">
          <label className="block flex-1">
            <span className="text-ink-muted-2 text-sm block mb-1">Coût d'achat d'un ticket (₽)</span>
            <NumberInput
              min={0}
              fallback={config.ticket_buy_cost}
              value={config.ticket_buy_cost}
              onCommit={(v) => updateConfig({ ticket_buy_cost: Math.max(0, v) })}
              className="w-full bg-white border-2 border-ink rounded px-3 py-2 text-ink text-sm outline-none"
            />
            <p className="text-ink-muted-2 text-xs mt-1">À 0, l'achat de tickets est masqué côté joueur.</p>
          </label>
          <label className="block flex-1">
            <span className="text-ink-muted-2 text-sm block mb-1">Achats max / jour</span>
            <NumberInput
              min={0}
              fallback={config.ticket_daily_buy_cap}
              value={config.ticket_daily_buy_cap}
              onCommit={(v) => updateConfig({ ticket_daily_buy_cap: Math.max(0, v) })}
              className="w-full bg-white border-2 border-ink rounded px-3 py-2 text-ink text-sm outline-none"
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          <input
            type="checkbox"
            checked={config.ticket_full_notify_enabled}
            onChange={(e) => updateConfig({ ticket_full_notify_enabled: e.target.checked })}
            className="w-4 h-4"
          />
          <span>Notifier les joueurs quand leurs tickets sont pleins</span>
        </label>
      </div>
    </div>
  )
}
