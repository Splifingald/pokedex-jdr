import { lazy, Suspense } from 'react'
import App from '@/App'
import { OnlinePage } from '@/pages/OnlinePage'
import { usePath } from './router'

const KitchenSink = lazy(() => import('@/screens/KitchenSink').then((m) => ({ default: m.KitchenSink })))

// /display et /battle rendent le MÊME écran partagé : les joueurs y arrivent en mode affichage et basculent en
// bataille quand le MJ le décide (/battle reste accepté pour les anciens liens). Le reste est l'app, qui lit son
// adresse elle-même (app/router.ts). /kitchen-sink : le catalogue du kit, en développement seulement.
export function Root() {
  const path = usePath()
  if (path === '/display' || path === '/battle') return <OnlinePage />
  if (import.meta.env.DEV && path === '/kitchen-sink')
    return (
      <Suspense fallback={null}>
        <KitchenSink />
      </Suspense>
    )
  return <App />
}

