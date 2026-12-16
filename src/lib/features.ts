import type { AdminParameters } from '@/types'

/**
 * Les fonctionnalités à interrupteur (Admin → Paramètres). Chacune a trois états :
 * - `off`   : personne ne la voit ;
 * - `admin` : seul le MJ la voit (pour l'essayer à la table avant les joueurs) ;
 * - `all`   : tout le monde.
 * Stockage rétro-compatible : le booléen historique `feature_<clé>_enabled` dit off / on, et
 * `feature_audience[<clé>] = 'admin'` restreint un « on » au MJ. Une base sans la colonne reste en « on pour tous ».
 */
export const FEATURE_KEYS = [
  'pokedex',
  'photo_capture',
  'pokemon',
  'inventory',
  'map',
  'gifting',
  'minijeux',
  'mining',
  'pension',
  'safari',
  'autobattle',
  'pvp',
  'chat',
  'online',
] as const
export type FeatureKey = (typeof FEATURE_KEYS)[number]
export type Audience = 'off' | 'admin' | 'all'

type FeatureParams = Pick<AdminParameters, `feature_${FeatureKey}_enabled`> & {
  feature_audience?: Partial<Record<FeatureKey, Audience>> | null
}

export function featureAudience(params: FeatureParams, key: FeatureKey): Audience {
  if (!params[`feature_${key}_enabled`]) return 'off'
  return params.feature_audience?.[key] === 'admin' ? 'admin' : 'all'
}

/** La fonctionnalité est-elle ouverte à cette personne ? */
export function featureOpen(params: FeatureParams, key: FeatureKey, isGm: boolean): boolean {
  const a = featureAudience(params, key)
  return a === 'all' || (a === 'admin' && isGm)
}

/** Les champs à écrire en base pour passer une fonctionnalité dans un état. */
export function audiencePatch(
  params: FeatureParams,
  key: FeatureKey,
  audience: Audience,
): Partial<AdminParameters> & { feature_audience: Partial<Record<FeatureKey, Audience>> } {
  const next = { ...(params.feature_audience ?? {}) }
  if (audience === 'admin') next[key] = 'admin'
  else delete next[key]
  return { [`feature_${key}_enabled`]: audience !== 'off', feature_audience: next } as never
}

export const AUDIENCE_LABEL: Record<Audience, string> = { off: 'Off', admin: 'MJ seul', all: 'Tous' }
