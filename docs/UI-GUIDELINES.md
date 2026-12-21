# Pokédex JDR — règles d'interface (« Pokédex crème »)

Les règles que suit chaque écran. Quand on ajoute ou change de l'interface, on suit cette page ; quand une règle ne
colle plus, on la change ici d'abord, puis dans le code. Inspirées des règles de Pokédice (son `docs/15`), adaptées à
l'identité de ce projet : un vieux Pokédex, coque rouge, panneaux crème, encre brune, pixels épais.

## 1. Le look en un paragraphe

Une **coque rouge** (`shell`, la barre du haut) sur un **fond nuit** (`app-bg`), des **panneaux crème** (`cream`)
cerclés d'**encre** (`ink`, 2–3 px) avec une **ombre dure** décalée (jamais floue), des coins légèrement arrondis
(6–8 px). Une seule police, **Jersey 25**. **Une action principale rouge** par écran au plus, **l'or** (`gold`)
pour ce qui est nouveau ou prêt, **le bleu** (`select`) pour une sélection, **le rouge pâle** pour ce qui retire.

## 2. Couleurs

Définies une fois dans `src/index.css` (`@theme`), utilisées comme classes Tailwind (`bg-cream`, `text-ink`,
`border-rule`…). **Jamais de `#hex` dans un composant quand un jeton existe**, jamais un quasi-doublon.

| Jeton | Valeur | Usage |
|---|---|---|
| `app-bg` | `#14162a` | Le fond de l'app |
| `cream` / `cream-secondary` / `cream-button` | `#f2ecd6` / `#e4dcc2` / `#e0d8bd` | Panneaux / cartes sur panneau / boutons neutres |
| `ink` / `ink-muted` / `ink-muted-2` | `#201c14` / `#5c5540` / `#8a8362` | Texte et contours / texte secondaire / indications (jamais un texte important) |
| `rule` | `#cfc7a8` | Filets, séparateurs, poignée de feuille |
| `shell` | `#dc0a2d` | La coque, l'action principale |
| `gold` / `gold-pale` | `#f0c419` / `#f5df9c` | Nouveau, prêt, récompense |
| `select` | `#4a7fd6` | Sélection (contour, onglet actif d'une liste) |
| `hp-green` / `hp-orange` / `hp-red` | | PV ≥ 50 %, 20–50 %, < 20 % |
| `xp-blue` | `#4a7fd6` | Barres d'XP |
| `tabbar-bg` / `tabbar-inactive` / `night-2` / `night-3` | | Barres et fonds nuit, case vide du Pokédex |
| `gm` | `#a3841a` | L'espace MJ uniquement (titres, cadres) |
| `danger` | `#c0392b` | Texte d'erreur, action destructive |

Les couleurs des types viennent de `lib/typeColors.ts` (via `TypeBadge`), jamais recopiées.

### Texte coloré sur la crème

Les couleurs des jauges (`hp-green`, `hp-orange`, `hp-red`, `xp-blue`) sont trop claires pour du texte sur la crème.
Pour du texte, prendre leur variante `-ink` (`text-hp-green-ink`…), à 4,5:1 au moins. `ink-muted-2` a été assombri
pour la même raison. Les badges de type assombrissent leur couleur jusqu'à ce que le blanc s'y lise
(`lib/contrast.ts`).


## 3. Texte

- **La racine est à 130 %** (`html { font-size: 130% }`) : Jersey 25 se lit petit, toute l'app est réglée dessus.
  Les tailles s'écrivent donc en `rem` (classes Tailwind `text-xs`… `text-2xl`), **jamais en `px`** : une taille en
  px échappe à l'échelle et tombe sous le plancher.
- **Plancher : 16 px** (`text-xs`, ≈ 15,6 px). Le corps de texte en `text-sm` ou plus. Un libellé gris qui ne fait que
  répéter ce qui est à côté disparaît plutôt que de rapetisser.
- Un seul `<h1>` par page (le titre de la barre du haut), titres dans l'ordre.
- Les boutons ne sont pas en majuscules forcées : la police porte déjà le caractère.
- Tout le texte est en français, dans les composants (pas de fichier de traductions : le projet est monolingue).

## 4. Formes et couches

- Cadres : `PANEL` (crème, 3 px, ombre `pixel`), `CARD` (crème secondaire, 2 px), `Panel` dans le kit.
- Ombres : `shadow-pixel-sm` / `shadow-pixel` / `shadow-pixel-lg`, toujours dures.
- **Couches** (`:root` dans `index.css`) : `--z-scene` 10, `--z-dock` 30, `--z-sheet` 50, `--z-modal` 60,
  `--z-toast` 80, `--z-moment` 90 (célébrations plein écran). Une surface flottante en prend une
  (`z-[var(--z-sheet)]`), jamais un `z-[n]` inventé. Les dialogues sont portés sur `<body>` et s'empilent dans l'ordre
  d'ouverture.
- Un cercle seulement pour ce qui est rond : un avatar, une pastille de compte.

## 5. Le kit de composants (`src/ui/`)

Tout composant du kit est sur `/kitchen-sink` (dev seulement), dans tous ses états. Un nouveau composant y va aussi.

| Composant | Quand | États |
|---|---|---|
| `Button` | Toute action | `primary` (rouge, l'action de l'écran), `secondary` (crème), `success` (vert), `danger` (rouge pâle), `gold` (une nouveauté à ouvrir), `ghost` ; tailles `sm` / `md` / `lg` ; `disabled` avec `reason` (dite à côté) ; `loading` |
| `IconButton` | Une action par une icône (fermer, retour, INFO) | Libellé obligatoire (`label`, lu par les lecteurs d'écran), 44 px au téléphone |
| `Panel`, `Card` | Un bloc de contenu | Titre optionnel, `tone="gm"` pour l'espace MJ |
| `Chip`, `FilterChips`, `Seg` | Une étiquette ; filtrer une liste ; 2–4 vues d'une même chose | `FilterChips` est un groupe radio avec compteurs, défile de côté ; `Seg` gère les flèches |
| `SearchField` | Chercher dans une liste | 44 px, libellé lecteur d'écran, recherche sans accents ni casse (`normalizeSearch`) |
| `Sheet` | Tout ce qu'on ouvre depuis un écran : fiche, liste, choix | Téléphone : du bas, poignée, ✕, 90 % de haut au plus, tête et pied fixes. PC : panneau ancré à droite |
| `Modal` | Une décision courte, un message | Centrée ; `dismissable={false}` pour un choix obligatoire |
| `ConfirmDialog` / `useConfirm()` | Confirmer une action coûteuse ou irréversible | Remplace `window.confirm` |
| `RulesModal` + `InfoButton` | Les règles d'une fonctionnalité | Bouton INFO discret au pied de sa page, jamais un bloc qui concurrence le contenu |
| `PageHead` | L'en-tête d'une page | Icône, titre, compteur ou action à droite |
| `BottomDock` | Les actions qui terminent un écran | Téléphone : épinglé en bas au-dessus de la barre d'onglets ; PC : au pied de la colonne |
| `EmptyState` | Une liste vide | Une icône, une phrase, une action éventuelle |
| `Skeleton` | Un contenu qui charge | Remplace « Chargement… » |
| `PokemonSprite` | Un Pokémon sujet de l'écran (fiche, équipe, scène) | Sprite **animé** (gen5ani) de la copie de Pokédice, puis Showdown, puis `image_miniature` ; silhouette |
| `PokemonIcon` | Un Pokémon dans une petite liste (recherche, rencontres) ; repli du Pokédex sans image | Icône de menu tirée d'un atlas unique (une requête pour tout le Pokédex) |
| `Overlay` | Le fond d'un ancien popup qu'on garde tel quel | Même comportement de dialogue que `Sheet` ; sans `onClose`, il attend une réponse (Échap et Retour ne le ferment pas). Pour un nouvel écran, prendre `Sheet` ou `Modal` |
| `useSpriteSource` | Un écran qui dessine lui-même le sprite (la scène de l'accueil) | Même ordre de sources que `PokemonSprite` |
| `FeatureSwitch` (`components/admin/`) | L'interrupteur d'une fonctionnalité dans l'espace MJ | Off / MJ seul / Tous ; prévient si la migration manque |
| `Toast` (`useToast`) | Un mot sur ce qui vient de se passer | Info et succès partent seuls (≥ 4 s, attendent sous le doigt) ; une erreur reste jusqu'à son ✕ |

**Comportement des dialogues** (`src/ui/useDialog.ts`, utilisé par `Sheet`, `Modal`, `Overlay` et la fiche Pokémon) : le focus entre, **Tab reste
dedans**, **la page derrière est inerte**, **Échap ferme le dialogue du dessus seulement**, le focus revient à ce qui
l'a ouvert, et **le bouton Retour du téléphone ferme le dialogue** au lieu de quitter l'app. Une fiche qui a sa
propre adresse (`/pokedex/025`) est `routed` : c'est le changement d'adresse qui la ferme.

## 6. Mise en page

- Téléphone d'abord, dès **360 px**. Rien ne défile de côté à 360, 390, 768 et 1280 px (`e2e/layout.spec.ts`).
- **Chaque endroit a une adresse** : `/`, `/pokedex`, `/pokedex/025`, `/pokemon`, `/pokemon/12`, `/sac`, `/carte`,
  `/activites/casino`… et l'espace MJ sous `/mj/…`. Retour revient en arrière, un lien se partage.
- **Cinq endroits pour un joueur** : Pokédex · Pokémon · (Accueil) · Sac · Carte. La barre d'onglets n'a jamais plus
  de cinq entrées et ne défile jamais.
- **La barre du haut** : le titre de la page (le `<h1>`), les Pokédollars (→ Sac), le chat (avec son compteur) et
  l'avatar du dresseur (→ son menu : profil, réglages, notifications, plein écran, espace MJ).
- **L'accueil** : la scène avec l'équipe qui se promène en haut, puis **les activités** en cartes (icône, nom, une
  ligne d'état vivante : « 3 tickets », « Œuf prêt ! »), puis le scan, l'action principale.
- **Les activités sont des pages** (`/activites/<id>` : Casino, Mini-jeux, Fouille, Pension, Safari, Combat auto,
  Défi PvP) : elles prennent la place du contenu sous la barre du haut (retour vers l'accueil) ; carte crème
  centrée sur PC, plein écran au téléphone ; règles derrière INFO au pied. Le chat garde sa vue plein écran (elle
  suit le clavier du téléphone) mais a son adresse, `/chat`.
- **La fiche d'un Pokémon** monte du bas au téléphone et s'ancre à droite sur PC, par-dessus la liste ; son action
  principale reste épinglée en bas.
- **L'espace MJ** (`/mj`) est un espace à part : un rail groupé (Séance, Référence, Jeu, Activités), une liste des
  sections au téléphone, jamais des onglets mêlés à ceux des joueurs.
- **Hors ligne**, un bandeau le dit sous la barre du haut.
- Marges de page 16 px, écarts 8–12 px entre cartes.
- **Cibles tactiles ≥ 44 px** au téléphone.
- **Une seule action rouge par écran**, à portée de pouce.
- Les colonnes côte à côte commencent à 1024 px (`lg:`), le rail latéral à 768 px (`md:`).

## 7. Accessibilité

- Contraste du texte 4,5:1 (3:1 à partir de 24 px). axe tourne dans `npm run e2e` et échoue sur un problème sérieux.
- Anneau de focus visible (3 px, `select`) au clavier.
- **Jamais la couleur seule** : un statut porte un mot ou une icône (PV en chiffres, « Prêt », un cadenas et sa raison).
- Un bouton désactivé dit pourquoi, en mots, à côté.
- Les messages vivants (toasts, résultats de dés) sont dans une région `aria-live`.
- **Chaque page se nomme** : `document.title` = « Sac · Pokédex JDR », et après une navigation le focus va au `<h1>`.
- Les grilles se parcourent aux flèches.

## 8. Mouvement

Un seul endroit décide de la quantité d'animation : `src/lib/motion.ts`.

| Niveau | Qui | Ce qui joue |
|---|---|---|
| `full` | Par défaut | Tout |
| `calm` | Le réglage « réduire les animations » du système, ou Réglages → Animations | Les animations CSS sont ramenées à 1 ms (`html[data-motion='calm']`) et l'équipe de l'accueil ne se promène plus (`useRoamPosition`) |

- Feuilles : montée en 220 ms. Barres de PV : 700 ms. Pression d'un bouton : il s'enfonce sur son ombre.
- Pas de flash d'écran plus de 3 fois par seconde.

## 9. Requêtes et images

- **Sprites animés** : ceux de Pokédice (copie Cloudflare des sprites de Pokémon Showdown, `VITE_SPRITES_HOST`, par
  défaut `https://pokedice-sprites.pages.dev`), à partir du numéro national du Pokémon. Si la copie échoue (ou tarde
  plus de 4 s), Showdown lui-même pendant 10 minutes, puis l'image du Pokédex (`image_miniature`). Un Pokémon sans
  numéro national (création du MJ) garde son image.
- **Le Pokédex montre ses propres images** (`image_miniature`), qui remplissent leur case comme avant la refonte ;
  l'icône de l'atlas `src/assets/pokemon-icons.png` ne sert que de repli (40 × 30 px : perdue au milieu d'une case
  de 100 px, elle laissait la grille vide). Les sprites animés sont pour les endroits où un Pokémon est le sujet.
- **Une grille a des cases égales** : la taille d'une carte ne dépend jamais de son image (le sprite est posé en
  `absolute inset-0` dans une case carrée). Un sprite animé est détouré au plus près : pas de `scale-…` dessus
  (`PokemonSprite paddedClassName` pour grossir seulement l'image du Pokédex).
- Dessiner en code ce qui peut l'être (cadres, pastilles, jauges) plutôt qu'ajouter une image.

- **Une partie lancée ne se quitte pas** (machine à sous, dés, Magikarp, combat, attaque PvP) : l'activité appelle
  `useActivityLock(true)` (`app/activityLock.ts`), la coquille cache alors la flèche retour, les liens de la barre du
  haut et les onglets, et le bouton Retour du téléphone reste sur la page.
- **Un titre ne se coupe pas** : celui de la barre du haut passe sur deux lignes au téléphone plutôt que « Mes Poké… ».

## 10. Chaque nouvelle fonctionnalité

- Un interrupteur **Off / MJ seul / Tous** dans Admin → Paramètres (`lib/features.ts`), **Off par défaut**. « MJ seul »
  permet d'essayer à la table avant que les joueurs ne la voient.
- Ses règles derrière un bouton **INFO** au pied de sa page (`InfoButton` + `RulesModal`), jamais une carte ni une
  pop-up qui s'impose sur la page.
- Ses composants sur `/kitchen-sink`.
