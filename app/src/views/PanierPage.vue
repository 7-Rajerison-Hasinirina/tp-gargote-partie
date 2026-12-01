<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Panier</ion-title>
        <ion-buttons slot="end">
          <ion-button v-if="lignes.length > 0" @click="vider">Vider</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="lignes.length === 0" class="ion-text-center">
        <p>
          <ion-text color="medium">Votre panier est vide.</ion-text>
        </p>
        <ion-button expand="block" router-link="/tabs/menu">Voir le menu</ion-button>
      </div>

      <ion-list v-else>
        <ion-item v-for="ligne in lignes" :key="ligne.plat.id">
          <ion-label>
            <h2>{{ ligne.plat.nom }}</h2>
            <p>{{ formatAriary(Number(ligne.plat.prix)) }} × {{ ligne.quantite }}</p>
          </ion-label>

          <div slot="end" style="display: flex; align-items: center; gap: 8px;">
            <ion-button fill="clear" @click="changerQuantite(ligne.plat.id, -1)">
              <ion-icon :icon="removeCircleOutline" />
            </ion-button>
            <ion-text color="primary">
              <strong>{{ ligne.quantite }}</strong>
            </ion-text>
            <ion-button fill="clear" @click="changerQuantite(ligne.plat.id, 1)">
              <ion-icon :icon="addCircleOutline" />
            </ion-button>
          </div>
        </ion-item>

        <ion-item lines="none">
          <ion-label>
            <h2>Total</h2>
          </ion-label>
          <ion-text color="primary" slot="end">
            <h2>{{ formatAriary(total) }}</h2>
          </ion-text>
        </ion-item>

        <ion-item lines="none">
          <ion-input
            v-model="table"
            type="number"
            label="Numéro de table"
            label-placement="floating"
            fill="outline"
            :class="{ 'ion-invalid ion-touched': erreurTable }"
            :error-text="erreurTable"
          />
        </ion-item>

        <ion-button expand="block" class="ion-margin-top" :disabled="envoi" @click="confirmer">
          Envoyer la commande
        </ion-button>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonText,
  IonButton,
  IonButtons,
  IonList,
  IonItem,
  IonLabel,
  IonIcon,
  IonInput,
  alertController,
  loadingController,
  toastController,
  useIonRouter,
} from '@ionic/vue';
import { addCircleOutline, removeCircleOutline } from 'ionicons/icons';
import { ref } from 'vue';
import { usePanier } from '@/composables/usePanier';
import { formatAriary } from '@/utils/format';
import api, { ErreurApi } from '@/services/api';
import type { NouvelleCommande } from '@/types/gargote';

const { lignes, changerQuantite, vider, total } = usePanier();
const table = ref('');
const erreurTable = ref('');
const envoi = ref(false);
const ionRouter = useIonRouter();

async function envoyer(): Promise<void> {
  const numeroTable = Number(table.value);
  if (!Number.isInteger(numeroTable) || numeroTable < 1 || numeroTable > 20) {
    erreurTable.value = 'Le numéro de table doit être un entier entre 1 et 20.';
    return;
  }

  erreurTable.value = '';
  envoi.value = true;
  const chargeur = await loadingController.create({ message: 'Envoi de la commande...' });

  try {
    await chargeur.present();
    const corps: NouvelleCommande = {
      table: numeroTable,
      lignes: lignes.value.map((ligne) => ({
        plat_id: ligne.plat.id,
        quantite: ligne.quantite,
      })),
    };

    const commande = await api.creerCommande(corps);
    vider();
    table.value = '';

    const toastSucces = await toastController.create({
      message: `Commande n°${commande.id} envoyée`,
      duration: 2000,
      position: 'top',
      color: 'success',
    });
    await toastSucces.present();
    await ionRouter.navigate('/tabs/commandes', 'forward', 'replace');
  } catch (e: unknown) {
    if (e instanceof ErreurApi && e.statut === 422) {
      erreurTable.value = e.details.table || e.message || 'La table est invalide.';
      return;
    }

    const toastErreur = await toastController.create({
      message: e instanceof Error ? e.message : 'Erreur inconnue.',
      duration: 2500,
      position: 'top',
      color: 'danger',
    });
    await toastErreur.present();
  } finally {
    envoi.value = false;
    await chargeur.dismiss();
  }
}

async function confirmer(): Promise<void> {
  const numeroTable = Number(table.value);
  if (!Number.isInteger(numeroTable) || numeroTable < 1 || numeroTable > 20) {
    erreurTable.value = 'Le numéro de table doit être un entier entre 1 et 20.';
    return;
  }

  erreurTable.value = '';
  const alerte = await alertController.create({
    header: 'Confirmer la commande',
    message: `Table ${table.value} : ${formatAriary(total.value)}`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Envoyer', role: 'confirm' },
    ],
  });

  await alerte.present();
  const { role } = await alerte.onDidDismiss();
  if (role === 'confirm') await envoyer();
}
</script>
