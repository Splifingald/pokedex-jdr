import { Children, type ReactNode } from 'react'

// Grille de cartes de stats (PV de base, dégâts, distance…) : trois cartes tiennent sur une ligne plutôt que d'en
// laisser une seule, orpheline, sur la deuxième ; deux ou quatre se rangent par deux.
export function StatGrid({ children }: { children: ReactNode }) {
  const count = Children.toArray(children).length
  return <div className={`grid gap-2 ${count === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>{children}</div>
}
