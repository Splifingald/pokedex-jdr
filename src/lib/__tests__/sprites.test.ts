import { beforeEach, describe, expect, it } from 'vitest'
import {
  currentHostIndex,
  hostFailed,
  iconIndex,
  nationalDex,
  resetSpriteHosts,
  SPRITE_HOSTS,
  spriteUrl,
} from '@/lib/sprites'

describe('sprites', () => {
  beforeEach(resetSpriteHosts)

  it('lit les numéros du Pokédex', () => {
    expect(nationalDex('025')).toBe(25)
    expect(nationalDex('#6')).toBe(6)
    expect(nationalDex('1025')).toBe(1025)
    expect(nationalDex('E-01')).toBeNull()
    expect(nationalDex('')).toBeNull()
    expect(nationalDex('0')).toBeNull()
  })

  it('construit les adresses animées', () => {
    expect(spriteUrl(25, 'https://x.dev')).toBe('https://x.dev/sprites/gen5ani/pikachu.gif')
    expect(spriteUrl(25, 'https://x.dev', true)).toBe('https://x.dev/sprites/gen5ani-shiny/pikachu.gif')
    expect(iconIndex(25)).toBeTypeOf('number')
  })

  it('lit la copie de Pokédice en premier, puis Showdown', () => {
    expect(SPRITE_HOSTS.at(-1)).toBe('https://play.pokemonshowdown.com')
    expect(SPRITE_HOSTS.length).toBe(2)
  })

  it('passe à Showdown pendant 10 minutes après un échec', () => {
    hostFailed(0, 1000)
    expect(currentHostIndex(2000)).toBe(1)
    expect(currentHostIndex(1000 + 10 * 60 * 1000 + 1)).toBe(0)
  })
})
