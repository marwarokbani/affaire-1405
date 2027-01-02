# القضية 1405

Jeu de détective en 3D dans le navigateur. Projet universitaire de Design Patterns, par Sahar et Morwa.

## Lancer le jeu

Il faut [Node.js](https://nodejs.org) 20.19 ou plus récent.

```bash
npm install
npm run dev
```

Ouvrez ensuite l'adresse affichée, en général http://localhost:5173.

Pour une présentation, la version compilée se charge plus vite :

```bash
npm run build
npm run preview
```

Une fois `npm install` terminé, le jeu fonctionne sans connexion Internet.

## Jouer sur téléphone

Ouvrez https://marwarokbani.github.io/affaire-1405/ dans Chrome ou Safari. Le jeu s'adapte au téléphone, debout ou couché.

| Geste | Effet |
|---|---|
| Glisser un doigt, ou toucher une flèche | Regarder autour de soi, ou tourner l'objet examiné |
| Toucher un point doré | Fouiller, ouvrir, examiner |
| Écarter deux doigts | Zoomer |

Le téléphone reçoit des textures et des modèles plus légers (`public/mobile`, créés par `node scripts/mobile.mjs`). Le bouton **SD / HD** change la qualité.

## Avant la présentation

- Branchez le PC : sur batterie, Windows peut ralentir la carte graphique.
- Dans **Paramètres > Système > Affichage > Graphiques**, réglez votre navigateur sur « Hautes performances ».
- Si l'image saccade, cliquez sur **الجودة** en haut à gauche pour passer en « خفيفة ».
- Pour repartir de zéro, choisissez **لعبة جديدة** sur l'écran d'accueil.

## Commandes

| Action | Effet |
|---|---|
| Flèches (écran ou clavier), ou glisser | Regarder autour de soi, ou tourner l'objet examiné |
| Cliquer sur un point doré | Fouiller, ouvrir, examiner |
| Molette | Zoomer |
| Échap | Reculer, reposer ou fermer |

## Règles

- Quatre affaires, dans l'ordre de votre choix.
- L'accusation s'ouvre quand toutes les preuves essentielles sont trouvées.
- Trois indices et deux accusations par affaire.
- Un indice coûte 1 point et une erreur 2 points. 0 ou 1 point : trois étoiles ; 2 ou 3 : deux ; 4 ou plus : une.

## Branches

- `main` : le code source.
- `gh-pages` : le jeu compilé (`npm run build`), affiché par GitHub Pages.

## Organisation du code

| Dossier | Contenu |
|---|---|
| `src/core` | `GameManager` (Singleton), souris et clavier |
| `src/states` | Phases du jeu (State) |
| `src/cases` | Une fabrique par affaire (Abstract Factory) |
| `src/clues` | Indices, `ClueFactory` et décorateurs |
| `src/search` | Objets et contenants (Composite) |
| `src/data` | Histoires et suspects ; textes de l'interface en tunisien dans `textes.json` |
| `src/engine` | Rendu, lumière, effets, papier |
| `src/world` | Entrepôt, meubles et accessoires construits en code |
| `src/ui` | Interface « dossier d'enquête » |
| `scripts` | Téléchargement des modèles et création des sons |
| `tests` | Parties jouées automatiquement à la souris |

L'explication des patrons se trouve dans [PATTERNS.md](PATTERNS.md) et les sources dans [CREDITS.md](CREDITS.md).

## Choix techniques

- **Nombre de lumières fixe.** Les mêmes lumières sont déplacées d'une pièce à l'autre, donc Three.js n'a pas à recompiler les matériaux pendant les transitions.
- **Ombres calculées à la demande.** Elles sont mises à jour seulement quand un objet bouge.
- **Chargement.** Tout est préparé derrière l'écran de chargement, car l'entrepôt montre les quatre pièces : l'image ne se fige pas quand on entre dans l'une d'elles.
- **Sons créés par code** (`scripts/generer-sons.mjs`), à la place de Freesound et Kenney.

## Tests

Avec Microsoft Edge installé, dans un premier terminal : `npx vite --port 5174`. Dans un second :

```bash
node tests/partie.mjs study          # study, office, museum ou bank
node tests/partie.mjs museum perdre  # défaite et nouvelle tentative
node tests/fin.mjs                   # écran final, sauvegarde, réglages
node tests/chargement.mjs            # durée du chargement et images figées
node tests/mobile.mjs portrait study # partie au doigt, écran de téléphone (portrait ou paysage)
node tests/perf-mobile.mjs           # fluidité sur une machine ralentie
```
