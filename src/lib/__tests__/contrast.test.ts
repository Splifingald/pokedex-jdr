import { describe, expect, it } from 'vitest'
import { contrast, readableOnWhiteText } from '@/lib/contrast'

describe('contrast', () => {
  it('noir sur blanc vaut 21', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0)
  })
  it('assombrit une couleur claire jusqu’à 4,5:1 avec le blanc', () => {
    const out = readableOnWhiteText('#78c850')
    expect(contrast(out, '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
  it('garde une couleur déjà lisible', () => {
    expect(readableOnWhiteText('#1c1e38')).toBe('#1c1e38')
  })
})
