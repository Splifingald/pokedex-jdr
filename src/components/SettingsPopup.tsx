import { useState } from 'react'
import type { Player } from '../types'
import { useFullscreen, isFullscreenSupported } from '../hooks/useFullscreen'
import { usePushNotifications } from '../hooks/usePushNotifications'
import { AddToHomeScreenModal } from './AddToHomeScreenModal'
import { Button, Seg, Sheet, Tag, useConfirm } from '@/ui'
import { navigate } from '@/app/router'
import { setMotionPref, useMotionPref, type MotionPref } from '@/lib/motion'

const ADMIN_PASSWORD = 'Rioluxray171216'

async function hardRefresh() {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((reg) => reg.unregister()))
    }
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key)))
    }
  } finally {
    window.location.reload()
  }
}

interface Props {
  player: Player | null
  isAdmin: boolean
  notificationsAvailable: boolean
  onRequestLogin: () => void
  onOpenProfile: () => void
  onLogout: () => void
  onAdminSuccess: () => void
  onAdminLogout: () => void
  onClose: () => void
}

/**
 * Le menu du dresseur (l'avatar de la barre du haut) : son profil, ses réglages, l'espace MJ, la connexion.
 * Rien à jouer ici : les activités sont sur l'accueil.
 */
export function SettingsPopup({ player, isAdmin, notificationsAvailable, onRequestLogin, onOpenProfile, onLogout, onAdminSuccess, onAdminLogout, onClose }: Props) {
  const { isFullscreen, toggle } = useFullscreen()
  const { supported, needsInstall, permission, subscribed, ready, loading, enable, disable } = usePushNotifications(player?.id ?? null)
  const motion = useMotionPref()
  const confirm = useConfirm()
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)
  const [adminPassword, setAdminPassword] = useState('')
  const [adminError, setAdminError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const handleToggleNotifications = async () => {
    if (subscribed) return disable()
    if (needsInstall) return setShowInstallPrompt(true)
    await enable()
  }

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (adminPassword === ADMIN_PASSWORD) {
      sessionStorage.setItem('adminMode', 'true')
      setAdminPassword('')
      setAdminError(null)
      onAdminSuccess()
    } else {
      setAdminError('Mot de passe incorrect.')
      setAdminPassword('')
    }
  }

  const leaveGm = async () => {
    if (await confirm({ title: 'Quitter le mode MJ ?', confirmLabel: 'Quitter' })) onAdminLogout()
  }

  return (
    <Sheet title={player ? player.name : 'Menu'} onClose={onClose}>
      <div className="pb-4">
        {player ? (
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-black/5 text-left"
          >
            <span
              className="w-14 h-14 rounded-full overflow-hidden shrink-0 border-[3px] border-ink flex items-center justify-center text-white text-xl font-bold"
              style={{ backgroundColor: player.color }}
            >
              {player.image_url ? <img src={player.image_url} alt="" className="w-full h-full object-cover" /> : player.name.slice(0, 1)}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-lg font-bold leading-tight truncate">{player.name}</span>
              <span className="block text-sm text-ink-muted">Niveau {player.level} · voir ma fiche</span>
            </span>
            {isAdmin && <Tag tone="gm">MJ</Tag>}
          </button>
        ) : (
          <div className="px-4 py-3 flex flex-col gap-2">
            <p className="text-base text-ink-muted">Connecte-toi pour retrouver ton équipe et ton sac.</p>
            <Button variant="primary" onClick={onRequestLogin}>
              Se connecter
            </Button>
          </div>
        )}

        <Group title="Réglages">
          {isFullscreenSupported && (
            <Row label="Plein écran">
              <Toggle on={isFullscreen} onClick={toggle} />
            </Row>
          )}
          {player && supported && (notificationsAvailable || subscribed) && (
            <Row label="Notifications" hint={permission === 'denied' ? 'Bloquées dans les réglages du navigateur' : undefined}>
              {permission !== 'denied' && (
                <Toggle on={subscribed} busy={loading || !ready} onClick={() => void handleToggleNotifications()} />
              )}
            </Row>
          )}
          <div className="px-4 py-3 flex flex-col gap-2">
            <span className="text-base font-bold">Animations</span>
            <Seg<MotionPref>
              label="Animations"
              value={motion}
              onChange={setMotionPref}
              options={[
                { value: 'auto', label: 'Auto' },
                { value: 'full', label: 'Toutes' },
                { value: 'calm', label: 'Réduites' },
              ]}
            />
            <span className="text-xs text-ink-muted">« Auto » suit le réglage de l'appareil.</span>
          </div>
          <Row label="Rafraîchir l'appli" hint="Recharge la dernière version">
            <Button size="sm" loading={refreshing} onClick={() => { setRefreshing(true); void hardRefresh() }}>
              Actualiser
            </Button>
          </Row>
        </Group>

        <Group title="Espace MJ" gm>
          {isAdmin ? (
            <div className="px-4 py-3 flex flex-col gap-2">
              <Button variant="gold" onClick={() => { onClose(); navigate('/mj') }}>
                Ouvrir l'espace MJ
              </Button>
              <Button size="sm" onClick={() => void leaveGm()}>
                Quitter le mode MJ
              </Button>
            </div>
          ) : (
            <form onSubmit={handleAdminSubmit} className="px-4 py-3 flex flex-col gap-2">
              <label htmlFor="gm-password" className="text-sm text-ink-muted">
                Mot de passe du MJ
              </label>
              <div className="flex gap-2">
                <input
                  id="gm-password"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  aria-invalid={!!adminError}
                  aria-describedby={adminError ? 'gm-error' : undefined}
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-[var(--radius-pixel)] border-2 border-ink bg-white text-ink text-base"
                />
                <Button type="submit">Entrer</Button>
              </div>
              {adminError && (
                <p id="gm-error" role="alert" className="text-sm text-danger">
                  {adminError}
                </p>
              )}
            </form>
          )}
        </Group>

        {player && (
          <div className="px-4 pt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
            <Button size="sm" onClick={onRequestLogin}>
              Changer de dresseur
            </Button>
            <Button size="sm" variant="danger" onClick={() => { onLogout(); onClose() }}>
              Se déconnecter
            </Button>
          </div>
        )}
      </div>

      {showInstallPrompt && <AddToHomeScreenModal onClose={() => setShowInstallPrompt(false)} />}
    </Sheet>
  )
}

function Group({ title, gm, children }: { title: string; gm?: boolean; children: React.ReactNode }) {
  return (
    <section className="mt-3">
      <h3 className={`px-4 pb-1 text-xs tracking-widest uppercase ${gm ? 'text-gm-ink' : 'text-ink-muted'}`}>{title}</h3>
      <div className="border-y-2 border-rule bg-cream-secondary/50">{children}</div>
    </section>
  )
}

function Row({ label, hint, children }: { label: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 min-h-[56px] py-2 border-b-2 border-rule last:border-b-0">
      <span className="flex-1 min-w-0">
        <span className="block text-base font-bold leading-tight">{label}</span>
        {hint && <span className="block text-xs text-ink-muted">{hint}</span>}
      </span>
      {children}
    </div>
  )
}

/** Un interrupteur : son état est dit en mots et par `aria-pressed`, pas seulement par la couleur. */
function Toggle({ on, busy, onClick }: { on: boolean; busy?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={busy}
      onClick={onClick}
      className={`min-w-[96px] min-h-[40px] px-3 rounded-full border-2 border-ink text-sm font-bold transition-colors disabled:opacity-60 ${
        on ? 'bg-[#bfe8cc] text-grass-ink' : 'bg-cream-button text-ink'
      }`}
    >
      {busy ? '…' : on ? 'Activé' : 'Désactivé'}
    </button>
  )
}
