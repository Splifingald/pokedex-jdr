import type { Page, Route } from '@playwright/test'
import { TABLES } from './fixtures'

/**
 * Simule l'API REST de Supabase (PostgREST) pour les tests : chaque table renvoie ses données de fixtures
 * (filtrées par les `eq.` simples de la requête), les écritures répondent OK, le temps réel est coupé.
 */
export async function mockSupabase(page: Page, overrides: Record<string, unknown[]> = {}) {
  const tables = { ...TABLES, ...overrides }
  await page.routeWebSocket(/mock\.supabase\.co/, () => {})
  await page.route('https://mock.supabase.co/**', async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    const m = url.pathname.match(/\/rest\/v1\/([a-z_]+)/)
    if (!m) return route.fulfill({ status: 200, json: {} })
    if (m[1] === 'rpc') return route.fulfill({ status: 200, json: null })
    let rows = [...(tables[m[1]] ?? [])] as Record<string, unknown>[]
    for (const [k, v] of url.searchParams) {
      if (v.startsWith('eq.')) rows = rows.filter((r) => !(k in r) || String(r[k]) === v.slice(3))
    }
    const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object')
    if (req.method() !== 'GET' && req.method() !== 'HEAD') {
      const body = req.postDataJSON?.() ?? null
      const out = Array.isArray(body) ? body : body ? [{ id: Date.now(), ...body }] : []
      return route.fulfill({ status: 201, json: single ? (out[0] ?? {}) : out })
    }
    if (single) {
      return rows[0]
        ? route.fulfill({ status: 200, json: rows[0] })
        : route.fulfill({ status: 406, json: { code: 'PGRST116', message: 'no rows' } })
    }
    return route.fulfill({ status: 200, json: rows, headers: { 'content-range': `0-${rows.length}/${rows.length}` } })
  })
  // Les sprites animés ne sont pas servis en test : une image vide suffit.
  await page.route('**/__sprites/**', (r) => r.fulfill({ status: 404 }))
  await page.route('https://play.pokemonshowdown.com/**', (r) => r.fulfill({ status: 404 }))
}

/** Ouvre l'app connecté en tant que Sacha (et en MJ si demandé). */
export async function openAs(
  page: Page,
  path = '/',
  { gm = false, player = true, tables = {} as Record<string, unknown[]> } = {},
) {
  await mockSupabase(page, tables)
  await page.addInitScript(
    ({ gm, player }) => {
      if (player) localStorage.setItem('currentPlayerId', '1')
      if (gm) sessionStorage.setItem('adminMode', 'true')
    },
    { gm, player },
  )
  await page.goto(path)
}
