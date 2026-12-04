<template>
  <section class="agenda-page">
    <div class="agenda-heading">
      <div>
        <p class="eyebrow">Club Faneva · Taekwondo ITF</p>
        <h2>Agenda</h2>
        <p class="agenda-subtitle">Stages, passages de grade et événements du club.</p>
      </div>
      <ion-button aria-label="Ajouter un événement" @click="ouvrirNouvelEvenement">
        <ion-icon slot="start" :icon="addOutline" /><span>Ajouter</span>
      </ion-button>
    </div>

    <div class="agenda-filters" aria-label="Filtrer les événements">
      <button :class="{ active: filtre === 'all' }" @click="filtre = 'all'">Tous</button>
      <button :class="{ active: filtre === 'upcoming' }" @click="filtre = 'upcoming'">À venir</button>
      <button :class="{ active: filtre === 'past' }" @click="filtre = 'past'">Passés</button>
    </div>

    <div v-if="loading" class="empty-state">Chargement de l’agenda…</div>
    <div v-else-if="loadError" class="empty-state">
      <strong>L’agenda n’est pas disponible.</strong>
      <p>{{ loadError }}</p>
      <ion-button @click="charger">Réessayer</ion-button>
    </div>
    <div v-else-if="filteredEvents.length" class="agenda-list">
      <article v-for="event in filteredEvents" :key="event.id" class="agenda-card">
        <div class="agenda-date-tile">
          <strong>{{ dayNumber(event.date) }}</strong>
          <span>{{ monthName(event.date) }}</span>
        </div>
        <div class="agenda-event-copy">
          <small class="agenda-weekday">{{ weekdayName(event.date) }}</small>
          <h3>{{ event.title }}</h3>
          <p v-if="event.startTime" class="agenda-meta">
            <ion-icon :icon="timeOutline" />{{ timeRange(event.startTime, event.endTime) }}
          </p>
          <p v-if="event.location" class="agenda-meta">
            <ion-icon :icon="locationOutline" />{{ event.location }}
          </p>
          <p v-if="event.details" class="agenda-details">{{ event.details }}</p>
        </div>
        <div class="agenda-actions">
          <ion-button fill="clear" aria-label="Modifier l’événement" @click="ouvrirEdition(event)">
            <ion-icon slot="icon-only" :icon="createOutline" />
          </ion-button>
          <ion-button fill="clear" color="danger" aria-label="Supprimer l’événement" @click="confirmerSuppression(event)">
            <ion-icon slot="icon-only" :icon="trashOutline" />
          </ion-button>
        </div>
      </article>
    </div>
    <div v-else class="empty-state agenda-empty">
      <ion-icon :icon="calendarOutline" />
      <strong>{{ events.length ? 'Aucun événement pour ce filtre.' : 'Votre agenda est vide.' }}</strong>
      <span>{{ events.length ? 'Choisissez un autre filtre.' : 'Ajoutez un événement pour commencer à planifier la vie du club.' }}</span>
      <ion-button v-if="!events.length" @click="ouvrirNouvelEvenement">Créer un événement</ion-button>
    </div>

    <ion-modal :is-open="editorOpen" @didDismiss="editorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="editorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingId ? 'Modifier l’événement' : 'Nouvel événement' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="enregistrer">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="schedule-form" @submit.prevent="enregistrer">
          <div class="field"><label for="eventTitle">Nom de l’événement *</label><input id="eventTitle" v-model="form.title" required placeholder="Ex. Stage fédéral ITF" /></div>
          <div class="field"><label for="eventDate">Date *</label><input id="eventDate" v-model="form.date" type="date" required /></div>
          <div class="form-pair">
            <div class="field"><label for="eventStart">Heure de début</label><input id="eventStart" v-model="form.startTime" type="time" /></div>
            <div class="field"><label for="eventEnd">Heure de fin</label><input id="eventEnd" v-model="form.endTime" type="time" /></div>
          </div>
          <div class="field"><label for="eventLocation">Lieu</label><input id="eventLocation" v-model="form.location" placeholder="Ex. Dojang du club" /></div>
          <div class="field"><label for="eventDetails">Détails</label><textarea id="eventDetails" v-model="form.details" rows="5" placeholder="Informations utiles aux membres…" /></div>
          <ion-button type="submit" expand="block">Enregistrer l’événement</ion-button>
        </form>
      </ion-content>
    </ion-modal>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonTitle, IonToolbar,
  alertController, toastController,
} from '@ionic/vue';
import { addOutline, calendarOutline, createOutline, locationOutline, timeOutline, trashOutline } from 'ionicons/icons';
import * as store from '../database';
import type { ClubEvent, ClubEventInput } from '../types';

const events = ref<ClubEvent[]>([]);
const loading = ref(true);
const loadError = ref('');
const filtre = ref<'all' | 'upcoming' | 'past'>('upcoming');
const editorOpen = ref(false);
const editingId = ref<string | undefined>();
const form = ref<ClubEventInput>(emptyEvent());
const today = localDateString();

const filteredEvents = computed(() => events.value.filter((event) => (
  filtre.value === 'all'
  || (filtre.value === 'upcoming' && event.date >= today)
  || (filtre.value === 'past' && event.date < today)
)));

function emptyEvent(): ClubEventInput {
  return { title: '', date: localDateString(), startTime: '', endTime: '', location: '', details: '' };
}

function localDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateAtNoon(date: string): Date {
  return new Date(`${date}T12:00:00`);
}

function dayNumber(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit' }).format(dateAtNoon(date));
}

function monthName(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(dateAtNoon(date)).replace('.', '');
}

function weekdayName(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(dateAtNoon(date));
}

function timeRange(start: string, end: string): string {
  return end ? `${start} – ${end}` : start;
}

async function notifier(message: string, color: 'success' | 'danger' = 'success'): Promise<void> {
  const toast = await toastController.create({ message, duration: 2200, position: 'top', color });
  await toast.present();
}

async function charger(): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    events.value = await store.listAgendaEvents();
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Erreur inconnue.';
    console.error('Échec du chargement de l’agenda.', error);
  } finally {
    loading.value = false;
  }
}

function ouvrirNouvelEvenement(): void {
  editingId.value = undefined;
  form.value = emptyEvent();
  editorOpen.value = true;
}

function ouvrirEdition(event: ClubEvent): void {
  editingId.value = event.id;
  form.value = {
    title: event.title,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    location: event.location,
    details: event.details,
  };
  editorOpen.value = true;
}

async function enregistrer(): Promise<void> {
  if (!form.value.title.trim() || !form.value.date) {
    await notifier('Indiquez le nom et la date de l’événement.', 'danger');
    return;
  }
  if (form.value.startTime && form.value.endTime && form.value.endTime < form.value.startTime) {
    await notifier('L’heure de fin doit être après l’heure de début.', 'danger');
    return;
  }
  try {
    await store.saveAgendaEvent(form.value, editingId.value);
    editorOpen.value = false;
    await charger();
    await notifier(editingId.value ? 'Événement mis à jour.' : 'Événement ajouté.');
  } catch (error) {
    console.error('Échec de l’enregistrement de l’événement.', error);
    await notifier('Enregistrement de l’événement impossible.', 'danger');
  }
}

async function confirmerSuppression(event: ClubEvent): Promise<void> {
  const alert = await alertController.create({
    header: `Supprimer « ${event.title} » ?`,
    message: 'Cet événement sera supprimé de l’agenda.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void supprimer(event); } },
    ],
  });
  await alert.present();
}

async function supprimer(event: ClubEvent): Promise<void> {
  try {
    await store.deleteAgendaEvent(event.id);
    await charger();
    await notifier('Événement supprimé.');
  } catch (error) {
    console.error('Échec de la suppression de l’événement.', error);
    await notifier('Suppression de l’événement impossible.', 'danger');
  }
}

onMounted(charger);
</script>
