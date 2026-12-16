import { useState } from 'react'
import type { AdminParameters } from '@/types'
import { AUDIENCE_LABEL, audiencePatch, featureAudience, type Audience, type FeatureKey } from '@/lib/features'
import { isAudienceColumnMissing } from '@/hooks/useAdminParameters'
import { Seg } from '@/ui'
import { cx } from '@/ui/cx'

const OPTIONS: { value: Audience; label: string }[] = (['off', 'admin', 'all'] as const).map((value) => ({
  value,
  label: AUDIENCE_LABEL[value],
}))

/**
 * L'interrupteur d'une fonctionnalité : Off / MJ seul / Tous (docs/UI-GUIDELINES.md §10). « MJ seul » sert à
 * l'essayer à la table avant de l'ouvrir aux joueurs.
 */
export function FeatureSwitch({
  featureKey,
  label,
  hint,
  parameters,
  onChange,
  indent,
}: {
  featureKey: FeatureKey
  label: string
  hint?: string
  parameters: AdminParameters
  onChange: (patch: Partial<AdminParameters>) => void
  indent?: boolean
}) {
  const value = featureAudience(parameters, featureKey)
  const [warned, setWarned] = useState(false)
  return (
    <div className={cx('flex flex-col gap-1.5 py-2.5', indent && 'pl-4 border-l-4 border-rule')}>
      <div className="min-w-0">
        <p className="text-ink font-bold text-base">{label}</p>
        {hint && <p className="text-ink-muted text-xs">{hint}</p>}
        {warned && (
          <p className="text-hp-red-ink text-xs" role="status">
            « MJ seul » demande la migration (supabase/temporary_migration.sql) : la fonctionnalité est restée ouverte à
            tous.
          </p>
        )}
      </div>
      <Seg
        label={`${label} : qui la voit`}
        options={OPTIONS}
        value={value}
        className="w-full"
        onChange={(a) => {
          onChange(audiencePatch(parameters, featureKey, a))
          // La base dit si la colonne manque après l'écriture : on prévient une fois la réponse revenue.
          if (a === 'admin') setTimeout(() => setWarned(isAudienceColumnMissing()), 1500)
          else setWarned(false)
        }}
      />
    </div>
  )
}
