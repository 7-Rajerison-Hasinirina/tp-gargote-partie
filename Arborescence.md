# Arborescence du projet

## Structure hierarchique

```text
tp-gargote-partie/
|
|-- .DS_Store
|-- .gitignore
|-- A-FAIRE.md
|-- README.md
|-- README-partie2.md
|-- Arborescence.md
|
|-- api/
|   |-- package.json
|   `-- server.js
|
|-- app/
|   |-- .env
|   |-- .gitignore
|   |-- capacitor.config.json
|   |-- index.html
|   |-- package.json
|   |-- package-lock.json
|   |-- tsconfig.js.json
|   |-- tsconfig.json
|   |-- vite.config.js
|   |
|   |-- public/
|   |   `-- favicon.svg
|   |
|   `-- src/
|       |-- App.vue
|       |-- env.d.ts
|       |-- firebase.ts
|       |-- main.ts
|       |
|       |-- composables/
|       |   |-- useFavoris.ts
|       |   `-- usePanier.ts
|       |
|       |-- router/
|       |   `-- index.ts
|       |
|       |-- services/
|       |   |-- api.ts
|       |   `-- stockage.ts
|       |
|       |-- theme/
|       |   `-- variables.css
|       |
|       |-- types/
|       |   `-- gargote.ts
|       |
|       |-- utils/
|       |   `-- format.ts
|       |
|       `-- views/
|           |-- CommandesPage.vue
|           |-- MenuPage.vue
|           |-- PanierPage.vue
|           |-- PlatDetailPage.vue
|           `-- TabsPage.vue
|
|-- app-reference/
|   |-- .env
|   |-- .gitignore
|   |-- LISEZMOI.md
|   |-- capacitor.config.json
|   |-- index.html
|   |-- package.json
|   |-- package-lock.json
|   |-- vite.config.js
|   |
|   |-- public/
|   |   `-- favicon.svg
|   |
|   `-- src/
|       |-- App.vue
|       |-- main.js
|       |
|       |-- composables/
|       |   `-- usePanier.js
|       |
|       |-- router/
|       |   `-- index.js
|       |
|       |-- services/
|       |   `-- api.js
|       |
|       |-- theme/
|       |   `-- variables.css
|       |
|       |-- utils/
|       |   `-- format.js
|       |
|       `-- views/
|           |-- CommandesPage.vue
|           |-- MenuPage.vue
|           |-- PanierPage.vue
|           |-- PlatDetailPage.vue
|           `-- TabsPage.vue
|
`-- exercices/
    |-- .DS_Store
    |-- package.json
    |-- package-lock.json
    |-- tsconfig.json
    |
    |-- js/
    |   |-- diagnostic.js
    |   |-- donnees.js
    |   `-- verifier.js
    |
    `-- ts/
        |-- 01-types.ts
        |-- 02-interfaces.ts
        |-- 03-fonctions.ts
        |-- 04-generiques.ts
        |-- 05-async.ts
        `-- verifier.ts
```

## Organisation fonctionnelle

### Racine

- `README.md` : consignes de la partie 1.
- `README-partie2.md` : consignes de la partie 2.
- `A-FAIRE.md` : suivi des taches du projet.
- `.gitignore` : exclusions Git communes aux projets Node/Ionic.

### API

- `api/server.js` : serveur HTTP, donnees en memoire et routes REST.
- `api/package.json` : scripts npm de lancement de l'API.

Donnees gerees :

- categories ;
- plats ;
- commandes ;
- lignes de commande.

Routes principales :

- `GET /api/categories`
- `GET|POST /api/plats`
- `GET /api/plats/:id`
- `GET|POST /api/commandes`
- `GET /api/commandes/:id`

### Application principale

- `app/src/main.ts` : initialisation Ionic/Vue.
- `app/src/App.vue` : composant racine.
- `app/src/router/index.ts` : navigation.
- `app/src/views/` : pages de menu, detail, panier et commandes.
- `app/src/composables/` : gestion reactive du panier et des favoris.
- `app/src/services/` : accès Firestore et stockage local.
- `app/src/types/gargote.ts` : modeles TypeScript des donnees.
- `app/src/utils/format.ts` : fonctions de formatage.
- `app/src/theme/variables.css` : theme Ionic.
- `app/src/firebase.ts` : configuration Firebase.

### Application de reference

- `app-reference/` : implementation de reference en JavaScript correspondant a la fin de la partie 1.
- Cette version sert de secours si l'application principale n'est pas complete.

### Exercices

- `exercices/js/` : exercices JavaScript de diagnostic et verification.
- `exercices/ts/` : exercices progressifs sur les types, interfaces, fonctions, generiques et programmation asynchrone.
- `exercices/tsconfig.json` : configuration TypeScript.

## Hierarchie des donnees

### Categorie

```text
Categorie
|-- id: number
`-- nom: string
```

### Plat

```text
Plat
|-- id: number
|-- nom: string
|-- description: string
|-- prix: string
|-- categorie_id: number
|-- disponible: boolean
`-- categorie: Categorie | null
```

### Ligne de panier

```text
LignePanier
|-- plat: Plat
`-- quantite: number
```

### Nouvelle commande

```text
NouvelleCommande
|-- table: number
`-- lignes: NouvelleLigneCommande[]
    |-- plat_id: number
    `-- quantite: number
```

### Commande

```text
Commande
|-- id: string (identifiant du document Firestore)
|-- table: number
|-- date: string
|-- statut: en_attente | confirmee | terminee | annulee
|-- total: string
`-- lignes: LigneCommande[]
    |-- plat_id: number
    |-- nom: string
    |-- quantite: number
    |-- prix_unitaire: string
    `-- sous_total: string
```

## Elements generes ou ignores

Ces dossiers sont excludes de l'arborescence suivie par Git ou sont generes automatiquement :

- `app/node_modules/`
- `app/dist/`
- `exercices/node_modules/`
- Dossiers natifs `android/` et `ios/`, lors de leur ajout avec Capacitor.

Les repertoires `node_modules/`, `dist/`, `android/` et `ios/` sont declares dans `.gitignore`.
