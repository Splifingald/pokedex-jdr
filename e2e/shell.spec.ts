import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { openAs } from './mock'

async function seriousAxe(page: Page) {
  const axe = await new AxeBuilder({ page }).analyze()
  return axe.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.html.slice(0, 90)} ${n.any[0]?.message ?? ''}`).join(' | ')}`)
}

test.describe('coquille du joueur', () => {
  test("l'accueil montre le scan, les activités et la navigation", async ({ page }, info) => {
    await openAs(page, '/')
    await expect(page.getByRole('button', { name: /Scanner un Pokémon/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Activités' })).toBeVisible()
    const nav = page.getByRole('navigation', { name: /principale/i })
    await expect(nav.getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page')
    await page.waitForTimeout(500)
    await page.screenshot({ path: `e2e/.shots/home-${info.project.name}.png` })
    expect(await seriousAxe(page)).toEqual([])
  })

  test('une fiche du Pokédex a son adresse et se ferme au bouton Retour', async ({ page }, info) => {
    await openAs(page, '/')
    await page.getByRole('navigation', { name: /principale/i }).getByRole('link', { name: 'Pokédex' }).click()
    await expect(page).toHaveURL(/\/pokedex$/)
    await expect(page.getByRole('progressbar', { name: 'Pokémon découverts' })).toBeVisible()
    await page.screenshot({ path: `e2e/.shots/pokedex-${info.project.name}.png` })
    expect(await seriousAxe(page)).toEqual([])

    await page.getByRole('button', { name: /^Pikachu/ }).click()
    await expect(page).toHaveURL(/\/pokedex\/025$/)
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(/\/pokedex$/)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test("une adresse ouverte directement montre la fiche", async ({ page }) => {
    await openAs(page, '/pokedex/025')
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('Mes Pokémon range équipe et PC', async ({ page }, info) => {
    await openAs(page, '/pokemon')
    await expect(page.getByRole('region', { name: 'Équipe' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'PC' })).toBeVisible()
    await page.screenshot({ path: `e2e/.shots/pokemon-${info.project.name}.png` })

    // La fiche d'un Pokémon de l'équipe : l'action principale reste visible sans faire défiler
    await page.getByRole('region', { name: 'Équipe' }).getByRole('button').first().click()
    await expect(page).toHaveURL(/\/pokemon\/\d+$/)
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('button', { name: 'Mettre au PC' })).toBeInViewport()
    await page.waitForTimeout(400)
    await page.screenshot({ path: `e2e/.shots/pokemon-sheet-${info.project.name}.png` })
    expect(await seriousAxe(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(page).toHaveURL(/\/pokemon$/)
  })

  test("l'espace MJ est fermé aux joueurs et s'ouvre pour le MJ", async ({ page }, info) => {
    await openAs(page, '/mj/joueurs')
    await expect(page).toHaveURL(/\/$/)
    await openAs(page, '/mj/joueurs', { gm: true })
    await expect(page.getByText('Espace MJ').first()).toBeVisible()
    await page.screenshot({ path: `e2e/.shots/mj-${info.project.name}.png` })
  })
})

test.describe('Sac et Carte', () => {
  test('le Sac se lit et se règle au doigt', async ({ page }, info) => {
    await openAs(page, '/sac')
    await expect(page.getByRole('button', { name: 'Ajouter 1 Pokédollar' })).toBeVisible()
    await page.screenshot({ path: `e2e/.shots/sac-${info.project.name}.png` })
    expect(await seriousAxe(page)).toEqual([])
  })

  test('la Carte sans image explique quoi faire', async ({ page }) => {
    await openAs(page, '/carte')
    await expect(page.getByText('Pas encore de carte')).toBeVisible()
    expect(await seriousAxe(page)).toEqual([])
  })
})

test.describe('activités en pages', () => {
  for (const id of ['casino', 'fouille', 'pension', 'safari', 'combat', 'pvp']) {
    test(`/activites/${id} est une page, avec retour et navigation`, async ({ page }, info) => {
      await openAs(page, `/activites/${id}`)
      await expect(page.getByRole('link', { name: 'Retour' })).toBeVisible()
      await expect(page.getByRole('navigation', { name: /principale/i })).toBeVisible()
      await page.waitForTimeout(600)
      await page.screenshot({ path: `e2e/.shots/act-${id}-${info.project.name}.png` })
      expect(await seriousAxe(page)).toEqual([])
      await page.getByRole('link', { name: 'Retour' }).click()
      await expect(page).toHaveURL(/\/$/)
    })
  }
})

test.describe('espace MJ', () => {
  test('les fonctionnalités ont trois états et « MJ seul » est écrit en base', async ({ page }, info) => {
    await openAs(page, '/mj/parametres', { gm: true })
    const safari = page.getByRole('radiogroup', { name: 'Safari : qui la voit' })
    await expect(safari).toBeVisible()
    const write = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().includes('admin_parameters'))
    await safari.getByRole('radio', { name: 'MJ seul' }).click()
    const body = (await write).postDataJSON()
    expect(body).toMatchObject({ feature_safari_enabled: true, feature_audience: { safari: 'admin' } })
    await expect(safari.getByRole('radio', { name: 'MJ seul' })).toHaveAttribute('aria-checked', 'true')
    await page.screenshot({ path: `e2e/.shots/mj-parametres-${info.project.name}.png`, fullPage: true })
    expect(await seriousAxe(page)).toEqual([])
  })
})
