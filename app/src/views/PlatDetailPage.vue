<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/menu" text="Menu" />
        </ion-buttons>
        <ion-title>Détail du plat</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="chargement" class="ion-text-center">
        <ion-spinner />
      </div>

      <div v-else-if="erreur" class="ion-text-center">
        <ion-text color="medium">
          <p>{{ erreur }}</p>
        </ion-text>
      </div>

      <ion-card v-else-if="plat">
        <ion-card-header>
          <ion-card-subtitle>{{ plat.categorie?.nom }}</ion-card-subtitle>
          <ion-card-title>{{ plat.nom }}</ion-card-title>
        </ion-card-header>

        <ion-card-content>
          <p>{{ plat.description }}</p>
          <p><strong>Prix :</strong> {{ formatAriary(Number(plat.prix)) }}</p>
          <p>
            <strong>Disponibilité :</strong>
            {{ plat.disponible ? 'Disponible' : 'Épuisé' }}
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCardContent,
  IonSpinner,
  IonText,
} from '@ionic/vue';
import api, { ErreurApi } from '@/services/api';
import { formatAriary } from '@/utils/format';
import type { Plat } from '@/types/gargote';

const route = useRoute();
const plat = ref<Plat | null>(null);
const chargement = ref(true);
const erreur = ref<string | null>(null);

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    const id = Number(route.params.id);
    plat.value = await api.getPlat(id);
  } catch (e: unknown) {
    if (e instanceof ErreurApi && e.statut === 404) {
      erreur.value = "Ce plat n'existe pas.";
      plat.value = null;
    } else {
      erreur.value = 'Impossible de charger ce plat.';
      console.error(e);
    }
  } finally {
    chargement.value = false;
  }
}

onMounted(charger);
</script>
