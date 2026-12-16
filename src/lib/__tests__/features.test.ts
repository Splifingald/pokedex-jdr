import { describe, expect, it } from 'vitest'
import { audiencePatch, featureAudience, featureOpen } from '@/lib/features'

const base = { feature_casino_enabled: true } as never

describe('features', () => {
  it('lit un booléen historique comme « tous »', () => {
    expect(featureAudience({ feature_pension_enabled: true } as never, 'pension')).toBe('all')
    expect(featureAudience({ feature_pension_enabled: false } as never, 'pension')).toBe('off')
  })
  it('restreint au MJ', () => {
    const p = { feature_safari_enabled: true, feature_audience: { safari: 'admin' } } as never
    expect(featureOpen(p, 'safari', false)).toBe(false)
    expect(featureOpen(p, 'safari', true)).toBe(true)
  })
  it('écrit les deux champs', () => {
    expect(audiencePatch(base, 'mining', 'admin')).toEqual({
      feature_mining_enabled: true,
      feature_audience: { mining: 'admin' },
    })
    const p = { feature_mining_enabled: true, feature_audience: { mining: 'admin', pvp: 'admin' } } as never
    expect(audiencePatch(p, 'mining', 'off')).toEqual({
      feature_mining_enabled: false,
      feature_audience: { pvp: 'admin' },
    })
  })
})
