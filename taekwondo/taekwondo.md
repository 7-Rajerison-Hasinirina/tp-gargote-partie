# Taekwondo Club — application mobile

Application Ionic + Vue autonome pour le Club Faneva, adaptée aux téléphones et utilisable hors ligne.
La base SQLite reste sur l’appareil : aucune connexion Firebase ou API n’est
nécessaire. Le projet reprend la structure et les dépendances Ionic/Capacitor de
l’application de référence située dans `app-reference/`.

## Fonctionnalités

- Gestion des membres : identité, date de naissance, téléphone, adresse,
  parents et photo.
- Parcours individuel de grades avec date d’obtention et grade actuel calculé
  depuis la date la plus récente.
- Notes privées modifiables et supprimables sur chaque fiche.
- Export de fiche membre PDF structurée (téléchargement sur le web, menu de
  partage Android), avec informations, grade actuel, historique, notes et
  photo lorsqu’elle est disponible.
- Gestion complète du référentiel des grades : création, modification et
  suppression. Un grade déjà utilisé dans un parcours est protégé.
- Référentiel initial du 10e Keup au 9e Dan, avec les couleurs de ceintures et
  barrettes demandées.
- Onglet Théorie : neuf Tul Chang-Hon du 9e au 1er Keup, avec leur contexte,
  signification, nombre de mouvements, techniques et points à retenir. Les
  exercices Saju Jirugi et Saju Makgi du 10e Keup sont présentés séparément.
- Création, modification, suppression et recherche de fiches Tul et de notes
  théoriques simples, enregistrées dans SQLite.
- Guide théorique PDF embarqué pour lecture hors ligne sur le web et partage
  depuis Android.
- Agenda des événements du club avec création, modification, suppression et
  filtres par événements à venir ou passés.
- Programmes d’entraînement par date, composés d’activités horodatées et
  détaillées. Chaque activité possède un statut terminé/non terminé et un
  chronomètre au choix : compte à rebours ou chronomètre ascendant.
- Feuille de présence dans chaque entraînement, avec recherche par nom, prénom,
  téléphone ou grade, filtre par grade et cases à cocher Présent/Absent. Un
  membre non coché est compté absent.
- Statistiques individuelles de présence et d’absence dans la fiche du membre,
  regroupées par mois et par séance.
- Les événements, programmes et activités sont conservés dans SQLite hors
  ligne.
- SQLite sur Android ; SQLite via `jeep-sqlite` et stockage local IndexedDB pour
  le navigateur pendant le développement.

## Démarrer en local

Prérequis : Node.js 22.18 ou plus récent et npm.

```bash
cd taekwondo
npm ci
npm run dev
```

Ouvrir l’adresse indiquée par Vite (port 8101). La première ouverture initialise
la base locale et crée le référentiel de grades. Les versions web stockent la
base dans le navigateur ; effacer les données du navigateur efface également
ces données.

Vérifications :

```bash
npm run typecheck
npm run build
```

## Construire l’APK Android

Le workflow GitHub Actions `.github/workflows/taekwondo.yml` construit
automatiquement l’APK de débogage à chaque push ou pull request. Il est aussi
déclenchable manuellement depuis l’onglet **Actions** du dépôt.

Pour construire localement avec Android SDK et Java 21 installés :

```bash
cd taekwondo
npm ci
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

L’APK est produit dans
`taekwondo/android/app/build/outputs/apk/debug/app-debug.apk`. GitHub Actions
publie le même fichier sous l’artifact `taekwondo-debug-apk`.
