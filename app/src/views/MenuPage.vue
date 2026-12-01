<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Menu du jour</ion-title>
      </ion-toolbar>

      <ion-toolbar>
        <ion-searchbar v-model="recherche" placeholder="Rechercher un plat" :debounce="250" />
      </ion-toolbar>

      <ion-toolbar>
        <ion-segment v-model="categorieChoisie" scrollable @ion-change="charger">
          <ion-segment-button value="toutes">
            <ion-label>Tout</ion-label>
          </ion-segment-button>
          <ion-segment-button v-for="c in categories" :key="c.id" :value="String(c.id)">
            <ion-label>{{ c.nom }}</ion-label>
          </ion-segment-button>
          <ion-segment-button value="favoris">
            <ion-label>Favoris</ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ion-refresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <div v-if="chargement" class="ion-text-center ion-padding">
        <ion-spinner />
      </div>

      <div v-else-if="erreur" class="ion-padding">
        <ion-text color="danger">
          <p>{{ erreur }}</p>
        </ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <div v-else-if="platsFiltres.length === 0" class="ion-padding">
        <ion-text>
          <p>Aucun plat ne correspond.</p>
        </ion-text>
      </div>

      <ion-list v-else>
        <ion-item v-for="plat in platsFiltres" :key="plat.id">
          <ion-label>
            <h2>{{ plat.nom }}</h2>
            <h3>{{ plat.description }}</h3>
            <p>{{ plat.categorie?.nom }}</p>
          </ion-label>

          <div slot="end" style="display: flex; align-items: center; gap: 8px;">
            <ion-text color="primary">
              <h2>{{ formatAriary(Number(plat.prix)) }}</h2>
            </ion-text>
            <ion-badge v-if="!plat.disponible" color="medium">Épuisé</ion-badge>
            <ion-button fill="clear" color="danger" @click.stop.prevent="basculer(plat.id)">
              <ion-icon slot="icon-only" :icon="estFavori(plat.id) ? heart : heartOutline" />
            </ion-button>
            <ion-button slot="end" fill="clear" :disabled="!plat.disponible"
              @click.stop.prevent="ajouterAuPanier(plat)">
              <ion-icon slot="icon-only" :icon="addCircleOutline" />
            </ion-button>
          </div>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import type { RefresherCustomEvent } from '@ionic/vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonList, IonItem, IonLabel, IonSpinner, IonText, IonButton,
  IonSegment, IonSegmentButton, IonSearchbar, IonBadge,
  IonRefresher, IonRefresherContent, IonIcon, toastController,
} from '@ionic/vue';
import { addCircleOutline, heart, heartOutline } from 'ionicons/icons';
import api from '@/services/api';
import { formatAriary } from '@/utils/format';
import { usePanier } from '@/composables/usePanier';
import { useFavoris } from '@/composables/useFavoris';
import type { Categorie, Plat } from '@/types/gargote';

const { ajouter } = usePanier();
const { estFavori, basculer } = useFavoris();

const plats = ref<Plat[]>([]);
const categories = ref<Categorie[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);
const recherche = ref('');
const categorieChoisie = ref('toutes');

const platsFiltres = computed<Plat[]>(() => {
  let resultat = plats.value;

  if (categorieChoisie.value === 'favoris') {
    resultat = resultat.filter((plat) => estFavori(plat.id));
  }

  const terme = recherche.value.trim().toLowerCase();
  if (!terme) return resultat;
  return resultat.filter((plat) => plat.nom.toLowerCase().includes(terme));
});

async function chargerCategories(): Promise<void> {
  try {
    categories.value = await api.getCategories();
  } catch (e) {
    console.error('Erreur lors du chargement des catégories', e);
    categories.value = [];
  }
}

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;
  const categorieId = categorieChoisie.value === 'toutes' || categorieChoisie.value === 'favoris'
    ? undefined
    : Number(categorieChoisie.value);

  try {
    plats.value = await api.getPlats(categorieId);
  } catch (e) {
    erreur.value = "Impossible de joindre l'API. Est-elle lancée ?";
    console.error(e);
  } finally {
    chargement.value = false;
  }
}

async function rafraichir(event: RefresherCustomEvent): Promise<void> {
  await charger();
  event.target.complete();
}

async function ajouterAuPanier(plat: Plat): Promise<void> {
  ajouter(plat);
  const toast = await toastController.create({
    message: `${plat.nom} ajouté au panier`,
    duration: 1500,
    position: 'top',
    color: 'secondary',
  });
  await toast.present();
}

onMounted(async () => {
  await chargerCategories();
  await charger();
});
</script>

