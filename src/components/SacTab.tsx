import { useState, useMemo } from 'react'
import type { Item, Player, PlayerItem } from '../types'
import { POKEDOLLAR_ITEM_NAME } from '../types'
import { usePlayerItems } from '../hooks/usePlayerItems'
import { ItemSearchInput } from './ItemSearchInput'
import { ItemPopup } from './ItemPopup'
import { NumberInput } from './NumberInput'
import { EmptyState, FilterChips } from '@/ui'
import { flyCoin } from '../lib/flyCoin'
import { PokedollarIcon } from './PokedollarIcon'
import { useToast } from '../context/ToastContext'
import { BUTTON_STYLE } from '../lib/buttonStyles'
import { PANEL } from '../lib/panelStyles'
import { logHistoryEvent } from '../lib/historyLog'
import type { HistoryActionType } from '../types'

interface Props {
  player: Player
  items: Item[]
  itemsByName: Map<string, Item>
  playerItems: ReturnType<typeof usePlayerItems>
}

function PokedollarRow({ player, itemsByName, playerItems }: Pick<Props, 'player' | 'itemsByName' | 'playerItems'>) {
  const pokedollarItem = itemsByName.get(POKEDOLLAR_ITEM_NAME)
  const { pokedollars, setPokedollars } = playerItems

  const changePokedollars = (value: number) => {
    const clamped = Math.max(0, value)
    const delta = clamped - pokedollars
    setPokedollars(clamped)
    if (delta !== 0) {
      void logHistoryEvent('inventory', delta > 0 ? 'item_add' : 'item_remove', player.id, {
        item_nom: POKEDOLLAR_ITEM_NAME,
        delta: Math.abs(delta),
        total: clamped,
        source: 'le Sac',
      })
    }
  }

  return (
    <div className={`${PANEL} flex items-center gap-3 p-3 mb-3.5`}>
      <div className="w-10 h-10 shrink-0 flex items-center justify-center">
        <PokedollarIcon imageUrl={pokedollarItem?.image_url} className="w-full h-full" fallbackClassName="text-2xl" />
      </div>
      <span className="hidden sm:block text-ink font-bold flex-1 min-w-0 truncate">Pokédollars</span>
      <div className="flex items-center gap-2 flex-1 sm:flex-none min-w-0">
        <button
          onClick={() => changePokedollars(pokedollars - 1)}
          aria-label="Retirer 1 Pokédollar"
          className={`w-11 h-11 md:w-9 md:h-9 rounded-[var(--radius-pixel)] font-bold text-lg shrink-0 ${BUTTON_STYLE.gray}`}
        >
          −
        </button>
        <NumberInput
          min={0}
          value={pokedollars}
          onCommit={changePokedollars}
          label="Pokédollars"
          className="flex-1 sm:flex-none sm:w-24 min-w-0 min-h-[44px] text-center bg-white border-2 border-ink rounded-md py-1 text-ink"
        />
        <button
          onClick={() => changePokedollars(pokedollars + 1)}
          aria-label="Ajouter 1 Pokédollar"
          className={`w-11 h-11 md:w-9 md:h-9 rounded-[var(--radius-pixel)] font-bold text-lg shrink-0 ${BUTTON_STYLE.gray}`}
        >
          +
        </button>
      </div>
    </div>
  )
}

export function SacTab({ player, items, itemsByName, playerItems }: Props) {
  const { inventory, pokedollars, addItem, setQuantity, sellOne } = playerItems
  const { showToast } = useToast()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [category, setCategory] = useState('Tous')

  const logInventoryChange = (itemNom: string, delta: number, total: number, source: string) => {
    if (delta === 0) return
    const actionType: HistoryActionType = delta > 0 ? 'item_add' : 'item_remove'
    void logHistoryEvent('inventory', actionType, player.id, { item_nom: itemNom, delta: Math.abs(delta), total, source })
  }

  const ownedItems = useMemo(
    () =>
      inventory
        .filter((r) => r.item_nom !== POKEDOLLAR_ITEM_NAME)
        .sort((a, b) => a.item_nom.localeCompare(b.item_nom, 'fr')),
    [inventory]
  )

  // Catégories réelles présentes dans le sac (champ `type` du catalogue)
  const categories = useMemo(() => {
    const types = new Set<string>()
    for (const row of ownedItems) {
      const t = itemsByName.get(row.item_nom)?.type
      if (t) types.add(t)
    }
    return ['Tous', ...[...types].sort((a, b) => a.localeCompare(b, 'fr'))]
  }, [ownedItems, itemsByName])

  const filteredItems = useMemo(
    () =>
      category === 'Tous'
        ? ownedItems
        : ownedItems.filter((r) => itemsByName.get(r.item_nom)?.type === category),
    [ownedItems, category, itemsByName]
  )

  const ownedQty = useMemo(
    () => new Map(ownedItems.map((r) => [r.item_nom, r.quantity])),
    [ownedItems]
  )

  const selectedRow = selectedId != null ? inventory.find((r) => r.id === selectedId) : undefined

  const handleSelectItem = (item: Item) => {
    const total = (ownedQty.get(item.nom) ?? 0) + 1
    addItem(item.nom)
    logInventoryChange(item.nom, 1, total, 'le Sac')
    showToast(`${item.nom} ajouté au Sac !`)
  }

  const pokedollarImageUrl = itemsByName.get(POKEDOLLAR_ITEM_NAME)?.image_url

  const handleSell = (row: PlayerItem, rect: DOMRect) => {
    const item = itemsByName.get(row.item_nom)
    if (!item) return
    const value = item.vente
    flyCoin(rect, value, pokedollarImageUrl)
    sellOne(row, value)
    void logHistoryEvent('inventory', 'item_sale', player.id, {
      item_nom: POKEDOLLAR_ITEM_NAME,
      delta: value,
      total: pokedollars + value,
      source: `la vente de : ${row.item_nom}`,
    })
  }

  const categoryCount = (c: string) =>
    c === 'Tous' ? ownedItems.length : ownedItems.filter((r) => itemsByName.get(r.item_nom)?.type === c).length

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="max-w-5xl mx-auto">
      <div className="max-w-md mb-3.5">
        <ItemSearchInput options={items} ownedQty={ownedQty} onSelect={handleSelectItem} />
      </div>

      <PokedollarRow player={player} itemsByName={itemsByName} playerItems={playerItems} />

      {categories.length > 1 && (
        <FilterChips
          className="mb-3.5"
          label="Catégorie"
          value={category}
          onChange={setCategory}
          options={categories.map((c) => ({ value: c, label: c, count: categoryCount(c) }))}
        />
      )}

      {filteredItems.length === 0 ? (
        <div className="mt-6">
          <EmptyState tone="dark" title={ownedItems.length === 0 ? 'Ton sac est vide' : 'Rien dans cette catégorie'}>
            {ownedItems.length === 0
              ? 'Ajoute les objets que tu ramasses en jeu avec le champ ci-dessus.'
              : 'Choisis une autre catégorie.'}
          </EmptyState>
        </div>
      ) : (
        <ul className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {filteredItems.map((row) => {
            const item = itemsByName.get(row.item_nom)
            return (
              <li key={row.id} className={`${PANEL} flex items-center gap-2 p-2`}>
                <button
                  onClick={() => setSelectedId(row.id)}
                  className="flex items-center gap-2.5 flex-1 min-w-0 min-h-[44px] text-left"
                >
                  <div className="w-9 h-9 shrink-0 rounded-md border-2 border-ink bg-cream-secondary flex items-center justify-center overflow-hidden">
                    {item?.image_url ? (
                      <img src={item.image_url} alt="" className="max-w-[85%] max-h-[85%] object-contain" />
                    ) : (
                      <span className="text-xl">{item ? '🎒' : '❓'}</span>
                    )}
                  </div>
                  <span className="text-ink text-base leading-tight flex-1 min-w-0 line-clamp-2">{row.item_nom}</span>
                </button>
                <button
                  onClick={() => {
                    const total = Math.max(0, row.quantity - 1)
                    setQuantity(row, total)
                    logInventoryChange(row.item_nom, total - row.quantity, total, 'le Sac')
                  }}
                  aria-label={`Retirer 1 ${row.item_nom}`}
                  className={`w-11 h-11 md:w-9 md:h-9 rounded-[var(--radius-pixel)] font-bold text-lg shrink-0 ${BUTTON_STYLE.gray}`}
                >
                  −
                </button>
                <span className="min-w-8 text-center text-ink text-base font-bold shrink-0 tabular-nums" aria-label={`${row.quantity} ${row.item_nom}`}>
                  {row.quantity}
                </span>
                <button
                  onClick={() => {
                    const total = row.quantity + 1
                    setQuantity(row, total)
                    logInventoryChange(row.item_nom, total - row.quantity, total, 'le Sac')
                  }}
                  aria-label={`Ajouter 1 ${row.item_nom}`}
                  className={`w-11 h-11 md:w-9 md:h-9 rounded-[var(--radius-pixel)] font-bold text-lg shrink-0 ${BUTTON_STYLE.gray}`}
                >
                  +
                </button>
              </li>
            )
          })}
        </ul>
      )}
      </div>

      {selectedRow && (
        <ItemPopup
          row={selectedRow}
          item={itemsByName.get(selectedRow.item_nom)}
          pokedollarImageUrl={pokedollarImageUrl}
          onSetQuantity={(q) => {
            const total = Math.max(0, q)
            setQuantity(selectedRow, total)
            logInventoryChange(selectedRow.item_nom, total - selectedRow.quantity, total, 'le Sac')
          }}
          onSell={(rect) => handleSell(selectedRow, rect)}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  )
}
