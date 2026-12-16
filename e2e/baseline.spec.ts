import { test } from '@playwright/test'
import { openAs } from './mock'

test('baseline screenshots', async ({ page }, info) => {
  await openAs(page)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `e2e/.shots/home-${info.project.name}.png` })
})
