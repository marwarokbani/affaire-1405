# Les patrons de conception de l'affaire 1405

Le jeu utilise six patrons. Les cinq premiers sont demandés par le projet ; le Décorateur a été ajouté ensuite.

| Patron | Rôle dans le jeu | Fichier principal |
|---|---|---|
| Singleton | La partie en cours, unique | `src/core/GameManager.ts` |
| State | Les phases du jeu | `src/states/GameState.ts` |
| Factory | Créer un indice du bon type | `src/clues/ClueFactory.ts` |
| Abstract Factory | Créer toute une affaire assortie | `src/cases/CaseFactory.ts` |
| Composite | Fouiller objets et contenants de la même façon | `src/search/Searchable.ts` |
| Décorateur | Ajouter un verso ou une loupe à un indice | `src/clues/ClueDecorator.ts` |

## 1. Singleton

**Problème.** L'entrepôt, le carnet, l'accusation et le verdict lisent la même progression. Avec deux gestionnaires, une preuve trouvée pourrait manquer au dossier.

**Classe.** `GameManager` : constructeur privé, accès par `getInstance()`.

```mermaid
classDiagram
  class GameManager {
    -static instance : GameManager
    -progress
    -current : GameState
    -constructor()
    +static getInstance() GameManager
    +changeState(next)
    +addClue(caseId, clueId) boolean
    +canAccuse(caseId) boolean
    +accuse(caseId, suspectId) AccusationResult
  }
  GameManager --> GameManager : instance unique
```

**À dire à l'oral.** « Il n'y a qu'une partie en cours, donc un seul gestionnaire, que personne ne peut créer avec `new`. Tout le jeu passe par `getInstance()` et voit la même progression. »

## 2. State

**Problème.** La même action a un effet différent selon la phase. Glisser la souris tourne la tête pendant l'enquête, mais tourne l'objet pendant l'examen. Sans patron, chaque fonction contiendrait une longue suite de `if (phase === ...)`.

**Classes.** `GameState` (abstraite), `OpeningState`, `WarehouseState`, `InvestigationState`, `ExaminationState`, `AccusationState`, `VerdictState`, `FinalState`. `InputController` transmet la souris à l'état courant sans savoir lequel c'est.

```mermaid
classDiagram
  class GameState {
    <<abstract>>
    +enter()
    +exit()
    +onClick(hits)
    +onDrag(dx, dy)
    +onEscape()
  }
  GameManager o-- GameState : état courant
  InputController ..> GameState : transmet les entrées
  GameState <|-- OpeningState
  GameState <|-- WarehouseState
  GameState <|-- InvestigationState
  GameState <|-- ExaminationState
  GameState <|-- AccusationState
  GameState <|-- VerdictState
  GameState <|-- FinalState
```

```mermaid
stateDiagram-v2
  [*] --> Opening
  Opening --> Warehouse
  Warehouse --> Investigation : choisir une pièce
  Investigation --> Warehouse : sortir
  Investigation --> Examination : trouver un indice
  Examination --> Investigation : reposer
  Investigation --> Accusation : preuves essentielles réunies
  Accusation --> Investigation : revoir les preuves
  Accusation --> Verdict : signer
  Verdict --> Investigation : erreur ou nouvel essai
  Verdict --> Warehouse
  Verdict --> Final : quatre affaires résolues
```

**À dire à l'oral.** « Chaque phase du jeu est une classe qui réagit à sa façon au même clic. Pour ajouter une phase, on ajoute une classe au lieu de modifier des conditions partout. »

## 3. Factory

**Problème.** Un indice peut être un document, un objet ou un relevé électronique, et chacun se construit autrement. Le reste du jeu ne doit pas connaître ces détails.

**Classes.** `ClueFactory` lit le champ `type` des données et renvoie un `DocumentClue`, un `ObjectClue` ou un `DigitalClue`.

```mermaid
classDiagram
  class ClueFactory { +create(data) Clue }
  class Clue { <<abstract>> +createModel() }
  class BaseClue { <<abstract>> }
  ClueFactory ..> Clue : crée
  Clue <|-- BaseClue
  BaseClue <|-- DocumentClue
  BaseClue <|-- ObjectClue
  BaseClue <|-- DigitalClue
```

**À dire à l'oral.** « On donne une fiche de données à la fabrique, et elle choisit la bonne classe d'indice. Le code qui l'appelle ne voit que le type `Clue`. »

## 4. Abstract Factory

**Problème.** Une affaire est un ensemble cohérent : pièce, meubles, lumière, indices et suspects. Il ne faut jamais mélanger la cheminée de l'affaire 1 et les néons de la banque.

**Classes.** `CaseFactory` (abstraite) et ses quatre fabriques concrètes. `CaseScene` est le client : il assemble les produits sans savoir de quelle affaire il s'agit.

```mermaid
classDiagram
  class CaseFactory {
    <<abstract>>
    +createRoom() Group
    +createFurniture() Furniture
    +createLighting() RigDef
    +createClues(furniture) Searchable[]
    +createSuspects() Suspect[]
  }
  CaseFactory <|-- StudyCaseFactory
  CaseFactory <|-- OfficeCaseFactory
  CaseFactory <|-- MuseumCaseFactory
  CaseFactory <|-- BankCaseFactory
  CaseScene --> CaseFactory : utilise
  CaseFactory --> ClueFactory : délègue la création d'un indice
```

**À dire à l'oral.** « Chaque fabrique produit toute une famille d'éléments faits pour aller ensemble. Pour créer une cinquième affaire, on écrit une fabrique et un fichier de données, sans toucher au moteur. »

### Factory ou Abstract Factory : la différence

| | `ClueFactory` | `CaseFactory` |
|---|---|---|
| Ce qu'elle crée | **un** produit : un indice | **une famille** : pièce, meubles, lumière, indices, suspects |
| Comment elle choisit | un `switch` sur le type de la donnée | par héritage : on choisit la sous-classe |
| Nombre de fabriques | une seule | quatre, interchangeables |
| Question posée | « Quel type d'indice ? » | « Dans quel univers sommes-nous ? » |

## 5. Composite

**Problème.** Un tiroir contient une lettre et un coffret, et le coffret contient le testament. Le joueur clique de la même façon sur tout, et le jeu doit retrouver un indice à n'importe quelle profondeur.

**Classes.** `Searchable` (composant), `SearchableItem` (feuille), `Container` (composite).

```mermaid
classDiagram
  class Searchable {
    <<abstract>>
    +search() SearchResult
    +getClues() Clue[]
    +locate(clueId) Searchable
    +reset()
  }
  Searchable <|-- SearchableItem
  Searchable <|-- Container
  Container o-- "0..*" Searchable : contient
  SearchableItem --> Clue : peut porter
```

Exemple réel, dans l'affaire 3 :

```
La caisse de l'atelier      (Container)
└── Le coffret de pierres   (Container)
    └── La commande         (SearchableItem)
```

**À dire à l'oral.** « Un objet simple et un contenant ont la même méthode `search()`, donc le jeu les traite de la même façon. Le bouton Indice utilise `locate()`, qui descend dans les contenants et indique celui qu'il faut ouvrir. »

## 6. Décorateur

**Problème.** Certains indices ont un verso, d'autres se regardent à la loupe, et on pourrait vouloir les deux. Avec l'héritage seul, il faudrait une classe par combinaison.

**Classes.** `ClueDecorator` est un `Clue` qui contient un `Clue`. `ReversibleClue` ajoute le verso et `MagnifiedClue` la loupe. La fonction `decorateClue()` les empile selon les données.

```mermaid
classDiagram
  class Clue { <<abstract>> +label +examSize +backNote +createModel() }
  class ClueDecorator { <<abstract>> #inner : Clue }
  Clue <|-- BaseClue
  Clue <|-- ClueDecorator
  ClueDecorator o-- Clue : emballe
  ClueDecorator <|-- ReversibleClue
  ClueDecorator <|-- MagnifiedClue
```

**À dire à l'oral.** « Un décorateur emballe un indice et lui ajoute une capacité sans modifier sa classe. Comme il est lui-même un indice, le reste du jeu ne voit pas la différence. »

## Comment les patrons travaillent ensemble

Le joueur clique sur un tiroir :

1. `InputController` transmet le clic à l'état courant (**State**).
2. `InvestigationState` appelle `search()` (**Composite**).
3. L'indice trouvé a été créé par `ClueFactory` (**Factory**), puis enrichi d'un verso (**Décorateur**), dans la fabrique de l'affaire (**Abstract Factory**).
4. `GameManager` l'ajoute au dossier (**Singleton**).
