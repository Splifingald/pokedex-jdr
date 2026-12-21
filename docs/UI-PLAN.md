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
- ~~En plein combat, la flèche retour reste disponible~~ : corrigé à la revue du 21/12 (voir plus bas).
- `npx eslint .` : 144 problèmes, tous antérieurs à la refonte (146 au départ, surtout `set-state-in-effect`).

## Revue du 21/12 (après retour du MJ : « l'interface est très cassée »)

Chaque page comparée à son état d'avant la refonte (`5d79728`), au téléphone (360 / 412 px), sur tablette et sur PC.
Corrigé :

| Constat | Correction |
|---|---|
| Mes Pokémon : cartes de tailles différentes, la grille ne remplit pas la largeur | La carte prend toute sa case ; le sprite ne dicte plus sa taille (`e2e/review.spec.ts`) |
| Pokédex : icônes de 40 px perdues dans des cases de 100 px | Retour aux images du Pokédex, l'icône en repli |
| Accueil : les Pokémon de l'équipe (304 px) couvrent toute la scène, devenue plus basse | Leur taille suit la scène (unités `cq`), comme avant quand la scène faisait tout l'écran |
| Casino, Mini-jeux, Combat auto, Défi PvP : on pouvait quitter en pleine partie (ticket perdu, combat abandonné) | Verrou de partie : ni flèche retour, ni onglets, ni bouton Retour, comme l'ancien popup sans croix |
| Pension : les sprites animés agrandis ×1,6 débordent sur le nom | L'agrandissement ne s'applique plus qu'à l'image du Pokédex |
| Titres coupés au téléphone (« Mes Poké… », « Pensi… ») | Le voyant décoratif disparaît au téléphone, le titre passe sur deux lignes |
| Sac : noms d'objets coupés sur PC (« Pierre Fou… ») | Nom sur deux lignes, boutons ± plus petits à la souris |
| Fiche Pokémon : 3 stats sur une grille de 2 (une carte orpheline) | 3 colonnes quand il y a 3 stats |
| Menu du dresseur : « Changer de dresse… » | Les deux boutons s'empilent sur un petit écran |
| Boutons désactivés (ex. « Jouer » sans ticket) presque aussi vifs qu'actifs | Grisés en plus d'être estompés |
| Espace MJ → Paramètres : « MJ s… » coupé dans les interrupteurs | 2 colonnes au lieu de 3 jusqu'à 1536 px |
