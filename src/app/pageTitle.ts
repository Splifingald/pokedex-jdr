import { useEffect } from 'react'

/** Le titre de la page (le seul `<h1>`) et le titre de l'onglet du navigateur. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Pokédex JDR` : 'Pokédex JDR'
  }, [title])
}
