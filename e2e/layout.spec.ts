import { expect, test } from '@playwright/test'
import { openAs } from './mock'

// Aucune page ne défile de côté, du petit téléphone au PC.
const WIDTHS = [360, 390, 768, 1280]
const PATHS = ['/', '/pokedex', '/pokemon', '/sac', '/carte', '/activites/casino', '/activites/pension']

test.describe('mise en page', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop', 'les largeurs sont fixées à la main')
  })
  for (const width of WIDTHS) {
    test(`pas de défilement horizontal à ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      const overflow: string[] = []
      for (const path of PATHS) {
        await openAs(page, path)
        await page.waitForTimeout(400)
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        if (wide > 1) overflow.push(`${path} (+${wide}px)`)
      }
      expect(overflow).toEqual([])
    })
  }

  test('le bandeau hors ligne apparaît sans réseau', async ({ page, context }) => {
    await openAs(page, '/')
    await context.setOffline(true)
    await expect(page.getByRole('status').filter({ hasText: 'Hors ligne' })).toBeVisible()
    await context.setOffline(false)
    await expect(page.getByText('Hors ligne')).toHaveCount(0)
  })

  test('animations calmes : le réglage est appliqué à la page', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openAs(page, '/')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'calm')
  })
})
