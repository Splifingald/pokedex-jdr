import { expect, test } from '@playwright/test'
import { openAs } from './mock'
import { ITEMS, PLAYER_ITEMS } from './fixtures'

// Les corrections de la revue de la refonte (décembre 2026) : ce qui ne doit plus revenir.

test('Mes Pokémon : toutes les cartes de la grille ont la même taille', async ({ page }) => {
  await openAs(page, '/pokemon')
  // Des sprites de tailles très différentes (130 px et 600 px) : c'est ce qui déformait la grille
  let n = 0
  await page.route('**/__sprites/**', (r) =>
    r.fulfill({ path: n++ % 2 ? 'public/pokemon/150d.png' : 'public/pokemon/1d.png' }),
  )
  await page.reload()
  const cards = page.getByRole('region', { name: 'Équipe' }).getByRole('button')
  await expect(cards).toHaveCount(2)
  await page.waitForTimeout(500)
  const boxes = await cards.evaluateAll((els) =>
    els.map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.width), Math.round(r.height)]),
  )
  expect(new Set(boxes.map((b) => b.join('x'))).size).toBe(1)
})

test('une partie lancée ne se quitte pas : ni retour, ni onglets, ni bouton Retour', async ({ page }) => {
  await openAs(page, '/', {
    tables: {
      items: [
        ...ITEMS,
        {
          id: 99,
          nom: 'Ticket Casino',
          type: 'Unique',
          rarete: null,
          achat: 0,
          vente: 0,
          description: null,
          image_url: null,
        },
      ],
      player_items: [
        ...PLAYER_ITEMS,
        { id: 99, player_id: 1, item_nom: 'Ticket Casino', quantity: 2, created_at: '2026-01-01T00:00:00Z' },
      ],
    },
  })
  // Arrivé depuis l'accueil, comme un joueur : le bouton Retour a une page de l'app où revenir
  await page.getByRole('link', { name: /Casino/ }).click()
  await expect(page.getByRole('link', { name: 'Retour' })).toBeVisible()
  await page.getByRole('button', { name: /Jouer/ }).first().click()
  await expect(page.getByRole('link', { name: 'Retour' })).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: /principale/i })).toHaveCount(0)
  await page.goBack()
  await page.waitForTimeout(300)
  await expect(page).toHaveURL(/\/activites\/casino$/)
})

test('le titre de la barre du haut se lit en entier sur un petit téléphone', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'la largeur est fixée à la main')
  await page.setViewportSize({ width: 360, height: 780 })
  for (const path of ['/pokemon', '/activites/pension']) {
    await openAs(page, path)
    const h1 = page.locator('header h1')
    await expect(h1).toBeVisible()
    const cut = await h1.evaluate(
      (e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1,
    )
    expect(cut, path).toBe(false)
  }
})
