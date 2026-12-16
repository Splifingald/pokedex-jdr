// Contraste WCAG entre deux couleurs hexadécimales, et une couleur de fond assombrie jusqu'à ce qu'un texte blanc
// s'y lise (4,5:1). Sert aux badges de type : leurs couleurs d'origine sont gardées pour les jauges et les cartes.

function luminance(hex: string): number {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const cache = new Map<string, string>()

/** `hex`, assombrie par petits pas jusqu'à 4,5:1 avec du blanc. */
export function readableOnWhiteText(hex: string, ratio = 4.5): string {
  const hit = cache.get(hex)
  if (hit) return hit
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  let [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
  let out = `#${full}`
  for (let i = 0; i < 40 && contrast(out, '#ffffff') < ratio; i++) {
    r = Math.round(r * 0.94)
    g = Math.round(g * 0.94)
    b = Math.round(b * 0.94)
    out = '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')
  }
  cache.set(hex, out)
  return out
}
