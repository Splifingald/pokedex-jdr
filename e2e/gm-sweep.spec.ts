import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { openAs } from './mock'

// Chaque section de l'espace MJ s'ouvre sans erreur et sans problème d'accessibilité sérieux.
const SECTIONS = (
  process.env.GM_SECTIONS ??
  'journal rencontres ecran joueurs capacites types import parametres cadeaux chat historique casino magikarp ' +
    'fouille pension safari combat capacites-combat talents meteo pvp'
)
  .split(' ')
  .filter(Boolean)

for (const id of SECTIONS) {
  test(`/mj/${id}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openAs(page, `/mj/${id}`, { gm: true })
    await page.waitForTimeout(700)
    const axe = await new AxeBuilder({ page }).analyze()
    const bad = axe.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id} ×${v.nodes.length}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 70)).join(' | ')}`)
    expect({ errors, bad }).toEqual({ errors: [], bad: [] })
  })
}
