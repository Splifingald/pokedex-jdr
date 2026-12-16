import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mockSupabase } from './mock'

test.describe('kitchen sink', () => {
  test('affiche le kit sans problème d’accessibilité sérieux', async ({ page }, info) => {
    await mockSupabase(page)
    await page.goto('/kitchen-sink')
    await expect(page.getByRole('heading', { name: 'Kitchen sink' })).toBeVisible()
    await page.screenshot({ path: `e2e/.shots/kit-${info.project.name}.png`, fullPage: true })
    const axe = await new AxeBuilder({ page }).analyze()
    const bad = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  })

  test('une feuille garde le focus, se ferme à Échap et au bouton Retour', async ({ page }) => {
    await mockSupabase(page)
    await page.goto('/kitchen-sink')
    const opener = page.getByRole('button', { name: 'Sheet', exact: true })
    await opener.click()
    const dialog = page.getByRole('dialog', { name: 'Pikachu' })
    await expect(dialog).toBeVisible()
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab')
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
    await opener.click()
    await expect(dialog).toBeVisible()
    await page.goBack()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/kitchen-sink/)
  })
})
