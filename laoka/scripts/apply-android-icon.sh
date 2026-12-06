#!/bin/sh
set -eu

manifest="android/app/src/main/AndroidManifest.xml"
icon="android/app/src/main/res/drawable/ic_launcher.xml"

if [ ! -f "$manifest" ]; then
  echo "AndroidManifest.xml introuvable. Ajoutez d’abord la plateforme Android." >&2
  exit 1
fi

mkdir -p "$(dirname "$icon")"
cp android-icon/ic_launcher.xml "$icon"
sed -i \
  -e 's/android:icon="@mipmap\/ic_launcher"/android:icon="@drawable\/ic_launcher"/' \
  -e 's/android:roundIcon="@mipmap\/ic_launcher_round"/android:roundIcon="@drawable\/ic_launcher"/' \
  "$manifest"

if ! grep -Fq 'android:icon="@drawable/ic_launcher"' "$manifest"; then
  echo "Impossible de configurer l’icône Laoka dans AndroidManifest.xml." >&2
  exit 1
fi
