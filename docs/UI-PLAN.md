# Refonte UI/UX — le plan (décembre 2026)

Le Pokédex JDR avait reçu une maquette en juillet 2026 (`Pokémon Campaign Companion App/`) : ses couleurs et sa
police ont été appliquées, mais pas les composants partagés ni la navigation. Cette refonte s'inspire de Pokédice
(ses règles d'interface et sa « passe en profondeur ») et des bonnes pratiques mobiles. Les règles qui en sortent sont
dans [`UI-GUIDELINES.md`](UI-GUIDELINES.md).

## Décisions (2026-12-16)

1. **Garder l'identité « Pokédex crème »** (coque rouge, panneaux crème, encre brune), pas le style de Pokédice.
2. **Les activités deviennent des pages** (plus des pop-ups).
3. **Un espace MJ à part** (`/mj`), plus d'onglets d'admin dans la barre des joueurs.
4. **Français seulement.**
5. **Sprites animés de Pokédice** (sa copie des sprites de Showdown) partout où un Pokémon est le sujet.

## L'audit (avant)

| Constat | Mesure |
|---|---|
| Pop-ups faites main | 54 superpositions `fixed inset-0`, 34 fichiers popup/modal, 0 `role="dialog"`, Échap dans 11, couches au hasard |
| Pas d'adresses | Seul `/display` existe ; le bouton Retour du téléphone quitte l'app |
| Accueil encombré | Jusqu'à 8 boutons ronds sans état à droite, + chat et « Afficher l'écran » |
| Activités en pop-ups | Casino, Fouille, Pension, Safari, Combat auto (910 lignes), PvP (542) |
| Joueur et MJ mêlés | 10 onglets qui défilent en mode admin |
| Pas de jetons ni d'échelle | Hex bruts dans 114 fichiers ; 52 textes à 8–11 px |
| Accessibilité | 20 attributs `aria-*` pour 214 composants ; aucune prise en compte de « réduire les animations » |
| Pas de filet | Ni tests, ni Prettier, ni catalogue de composants |

## Les étapes

| # | Étape | Contenu | État |
|---|---|---|---|
| 1 | Fondations | Règles d'interface, jetons et couches, plancher de texte, Prettier / Vitest / Playwright + axe (Supabase simulé), `/kitchen-sink`, interrupteurs à trois états | ✅ |
| 2 | Kit de composants | `src/ui/` : dialogues accessibles, boutons, champs, puces, feuilles, toasts, sprites animés et icônes | ✅ |
| 3 | Navigation | Routes, coquille joueur (barre du haut, 5 onglets), nouvel accueil | ✅ |
| 4 | Écrans | Pokédex, Mes Pokémon, fiche Pokémon, Sac, Carte | ✅ |
| 5 | Activités | Chaque activité devient une page au même gabarit | ✅ |
| 6 | Espace MJ | `/mj` : rail groupé, panneaux d'admin, outils de séance | ✅ |
| 7 | Finitions | Niveaux d'animation, titres de page et focus, dialogues, hors ligne, axe vert | ✅ |

## Mise en place

1. **SQL à exécuter** : copier/coller le contenu de `supabase/temporary_migration.sql` dans le SQL Editor de Supabase
   (ajoute `admin_parameters.feature_audience`, pour l'état « MJ seul » des interrupteurs). Sans lui, tout marche
   comme avant, mais l'état « MJ seul » ne s'enregistre pas.
2. **Sprites animés** : rien à faire si la copie de Pokédice répond à `https://pokedice-sprites.pages.dev`. Sinon,
   définir `VITE_SPRITES_HOST` dans Netlify (même valeur que pour Pokédice) et redéployer. Sans copie, les sprites
   viennent de Showdown, puis de l'image du Pokédex.

## Tests

- `npm test` : les règles pures (`src/**/*.test.ts`).
- `npm run e2e` : les écrans, contre un Supabase simulé (`e2e/mock.ts`), au téléphone et sur PC, avec axe.
- `e2e/shell.spec.ts` : coquille, Pokédex, Mes Pokémon, fiche, Sac, Carte, activités, interrupteurs du MJ (axe).
- `e2e/gm-sweep.spec.ts` : les 21 sections de l'espace MJ s'ouvrent sans erreur ni problème axe sérieux.
- `e2e/layout.spec.ts` : pas de défilement de côté à 360 / 390 / 768 / 1280 px, bandeau hors ligne, mode calme.

## Ce qui reste (connu)

- **Pas d'interrupteur ancienne / nouvelle interface** : la refonte se teste sur la branche (aperçu Netlify) avant
  d'être fusionnée. Les interrupteurs à trois états sont, eux, en place pour les fonctionnalités.
- 48 couleurs écrites en dur restent (teintes ponctuelles : fonds pâles de succès / erreur, dégradés de bannières).
- Des emojis servent encore d'icônes dans certains écrans d'activité et de l'espace MJ.
- Les anciens popups gardent leur allure (`Overlay`) ; seuls leur comportement et leur accessibilité ont changé.
- En plein combat (Combat auto, Défi PvP), la flèche retour reste disponible ; l'ancien popup cachait sa croix.
- `npx eslint .` : 144 problèmes, tous antérieurs à la refonte (146 au départ, surtout `set-state-in-effect`).
