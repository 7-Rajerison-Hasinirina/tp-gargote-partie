# Laoka — application mobile

Application Ionic + Vue pour organiser les laoka de la semaine, noter les
ingrédients et leurs prix, puis retrouver les plats favoris. Les données sont
stockées localement dans SQLite ; l’application reste utilisable hors ligne.
Dans l’onglet des favoris, recherchez par nom ou ingrédient, filtrez par jour et
reprogrammez un plat avec le calendrier. L’icône Laoka est utilisée dans
l’en-tête et comme favicon.
Les illustrations de plats sont embarquées dans l’application. L’option **No
change** recopie les laoka et leurs ingrédients de la semaine précédente ; si
la semaine est déjà remplie, l’application demande confirmation avant de la
remplacer. Sur Android, le bouton Retour ferme d’abord les fenêtres ouvertes
et revient à l’onglet semaine depuis les favoris.

## Démarrer en local

Prérequis : Node.js 22.18 ou plus récent et npm.

```bash
cd laoka
npm ci
npm run dev
```

Le premier lancement ajoute un exemple pour le lundi 7 décembre 2026 :
tsaramaso (3 000 Ar) et totokena (4 500 Ar), soit 7 500 Ar au total. Le total
est calculé à partir des prix des ingrédients.

Vérifications :

```bash
npm run typecheck
npm run build
```

## Créer l’APK Android

Le workflow GitHub Actions `.github/workflows/laoka.yml` construit une APK
`laoka.apk` à chaque push ou pull request. L’artifact peut être téléchargé
depuis l’exécution du workflow dans l’onglet **Actions** du dépôt.

Pour construire localement avec Android SDK et Java 21 installés :

```bash
cd laoka
npm ci
npm run build
npx cap add android
sh scripts/apply-android-icon.sh
npx cap sync android
cd android
./gradlew assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk app/build/outputs/apk/debug/laoka.apk
```
