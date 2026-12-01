<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Commandes</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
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

      <div v-else-if="commandes.length === 0" class="ion-padding ion-text-center">
        <ion-text color="medium">
          <p>Aucune commande pour le moment.</p>
        </ion-text>
      </div>

      <ion-list v-else>
        <ion-item v-for="commande in commandes" :key="commande.id" lines="full">
          <ion-label>
            <div class="commande-header">
              <h2>Commande n° {{ commande.id }}</h2>
              <ion-badge :color="badgeCouleur(commande.statut)">
                {{ libelleStatut(commande.statut) }}
              </ion-badge>
            </div>

            <p>Table {{ commande.table }}</p>
            <p>{{ formatDate(commande.date) }}</p>
            <p class="details">
              {{ detailCommande(commande) }}
            </p>
            <p class="total">Total : {{ formatAriary(Number(commande.total)) }}</p>
          </ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { RefresherCustomEvent } from '@ionic/vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonText,
  IonButton,
  IonSpinner,
  IonBadge,
  IonRefresher,
  IonRefresherContent,
  onIonViewWillEnter,
} from '@ionic/vue';
import api from '@/services/api';
import { formatAriary, formatDate } from '@/utils/format';
import type { Commande, StatutCommande } from '@/types/gargote';

const commandes = ref<Commande[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

function detailCommande(commande: Commande): string {
  return commande.lignes
    .map((ligne) => `${ligne.quantite} × ${ligne.nom}`)
    .join(', ');
}

function libelleStatut(statut: StatutCommande): string {
  const libelles: Record<StatutCommande, string> = {
    en_attente: 'En attente',
    confirmee: 'Confirmée',
    terminee: 'Terminée',
    annulee: 'Annulée',
  };
  return libelles[statut] ?? statut;
}

function badgeCouleur(statut: StatutCommande): string {
  const couleurs: Record<StatutCommande, string> = {
    en_attente: 'warning',
    confirmee: 'success',
    terminee: 'tertiary',
    annulee: 'danger',
  };
  return couleurs[statut] ?? 'medium';
}

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;
  try {
    commandes.value = await api.getCommandes();
  } catch (e: unknown) {
    erreur.value = "Impossible de charger les commandes. L'API est-elle lancée ?";
    console.error(e);
  } finally {
    chargement.value = false;
  }
}

async function rafraichir(event: RefresherCustomEvent): Promise<void> {
  await charger();
  event.target.complete();
}

onIonViewWillEnter(() => {
  charger();
});
</script>

<style scoped>
.commande-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}

.details,
.total {
  margin-top: 6px;
}
</style>
