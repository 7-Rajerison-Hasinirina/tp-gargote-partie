# Ajeris

Application mobile hors ligne pour organiser les matières, les leçons, les devoirs et les tâches personnelles.

## Fonctions

- CRUD des matières (nom, crédits, semestre) et progression des tâches par matière.
- Ajout, modification, statut « À faire / Fini » et suppression des leçons, devoirs et tâches personnelles.
- Agenda filtrable par journée, tâches en retard et tâches terminées à une date choisie.
- Notifications locales Android des échéances et notifications du navigateur lorsque l’application web est ouverte.
- Chronomètre de concentration configurable par tâche, avec pause, reprise et mémorisation de la session.
- Plusieurs photos et notes audio par tâche; affichage détaillé, lecture audio et enregistrement des photos sur l’appareil. Les médias sont stockés localement, séparément des données du planning.
- Données stockées sur l’appareil; aucun compte requis.
- Navigation adaptée au bouton Retour Android.

## Tester dans le navigateur

```sh
npm install
npm run dev
```

Ouvrir `http://localhost:8103/`. Sur mobile, autoriser les notifications dans le navigateur pour recevoir les rappels pendant que l’application est ouverte. Autoriser l’accès au microphone pour enregistrer une note audio. Les photos enregistrées depuis le navigateur sont téléchargées par celui-ci.

## Générer l’APK Android

Un workflow GitHub Actions génère `ajeris.apk` dans l’artifact `ajeris-apk`.

Pour construire localement avec Node.js 22+ et Android SDK configuré :

```sh
npm install
npm run build
npx cap add android
sed -i '/<application/i\    <uses-permission android:name="android.permission.RECORD_AUDIO" />' android/app/src/main/AndroidManifest.xml
npx cap sync android
cd android
./gradlew assembleDebug
```

Le workflow Android ajoute automatiquement la permission microphone avant la synchronisation Capacitor.
L’APK reçoit son icône Ajeris depuis les ressources Android du dossier `assets/android-res/`. Sur Android, les photos téléchargées sont enregistrées dans `Documents/Ajeris`.
