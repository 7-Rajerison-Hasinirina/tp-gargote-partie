<template>
  <section class="training-page">
    <div class="training-heading">
      <div>
        <p class="eyebrow">Club Faneva · Taekwondo ITF</p>
        <h2>Entraînement</h2>
        <p class="agenda-subtitle">Planifiez les exercices et suivez la séance en direct.</p>
      </div>
      <label class="training-date-picker">
        <ion-icon :icon="calendarOutline" />
        <input v-model="selectedDate" aria-label="Date de l’entraînement" type="date" @change="chargerJour()" />
      </label>
    </div>

    <div v-if="loading" class="empty-state">Chargement du programme…</div>
    <div v-else-if="loadError" class="empty-state">
      <strong>Le programme n’est pas disponible.</strong>
      <p>{{ loadError }}</p>
      <ion-button @click="chargerJour">Réessayer</ion-button>
    </div>
    <template v-else>
      <div v-if="trainingDays.length" class="training-session-toolbar">
        <span>{{ trainingDays.length }} entraînement{{ trainingDays.length > 1 ? 's' : '' }} à cette date</span>
        <ion-button size="small" @click="ouvrirNouveauJour">
          <ion-icon slot="start" :icon="addOutline" /><span>Ajouter un autre</span>
        </ion-button>
      </div>
      <div v-if="trainingDays.length > 1" class="training-session-switcher" aria-label="Entraînements de cette date">
        <button
          v-for="session in trainingDays"
          :key="session.id"
          class="training-session-option"
          :class="{ active: trainingDay?.id === session.id }"
          @click="chargerJour(session.id)"
        >
          <strong>{{ session.title }}</strong>
          <small>{{ session.exercises.length }} activité{{ session.exercises.length === 1 ? '' : 's' }} · {{ session.exercises.filter((exercise) => exercise.completed).length }} terminée{{ session.exercises.filter((exercise) => exercise.completed).length === 1 ? '' : 's' }}</small>
        </button>
      </div>

      <template v-if="trainingDay">
        <div class="training-day-heading">
          <div>
            <p class="training-day-date">{{ formatLongDate(trainingDay.date) }}</p>
            <h3>{{ trainingDay.title }}</h3>
          </div>
          <div class="agenda-actions">
            <ion-button fill="clear" aria-label="Modifier le programme" @click="ouvrirEditionJour">
              <ion-icon slot="icon-only" :icon="createOutline" />
            </ion-button>
            <ion-button fill="clear" color="danger" aria-label="Supprimer le programme" @click="confirmerSuppressionJour">
              <ion-icon slot="icon-only" :icon="trashOutline" />
            </ion-button>
          </div>
        </div>
        <p v-if="trainingDay.notes" class="training-day-notes">{{ trainingDay.notes }}</p>
        <div class="training-progress">
          <div class="training-progress-label"><strong>Progression</strong><span>{{ completedCount }} / {{ trainingDay.exercises.length }} exercices terminés</span></div>
          <div class="training-progress-track"><span :style="{ width: `${progressPercent}%` }" /></div>
        </div>

        <section class="attendance-section">
        <div class="attendance-heading">
          <div>
            <h3>Présences</h3>
            <p>{{ trainingDay.title }} · {{ formatShortDate(trainingDay.date) }}</p>
          </div>
          <ion-button v-if="!attendanceOpen" size="small" @click="ouvrirFeuillePresence">
            <ion-icon slot="start" :icon="peopleOutline" /><span>Prendre les présences</span>
          </ion-button>
        </div>
        <template v-if="attendanceOpen">
          <div class="attendance-summary">
            <div><strong>{{ presentCount }}</strong><span>Présents</span></div>
            <div><strong>{{ absentCount }}</strong><span>Absents</span></div>
            <div><strong>{{ attendanceMembers.length }}</strong><span>Inscrits</span></div>
          </div>
          <ion-searchbar v-model="attendanceSearch" class="search-box attendance-search" placeholder="Nom, prénom, téléphone ou grade" />
          <div class="attendance-filters">
            <select v-model="gradeFilter" aria-label="Filtrer par grade">
              <option value="all">Tous les grades</option>
              <option v-for="grade in attendanceGrades" :key="grade" :value="grade">{{ grade }}</option>
            </select>
            <select v-model="presenceFilter" aria-label="Filtrer par statut de présence">
              <option value="all">Présents et absents</option>
              <option value="present">Présents</option>
              <option value="absent">Absents</option>
            </select>
          </div>
          <div v-if="filteredAttendance.length" class="attendance-list">
            <article v-for="member in filteredAttendance" :key="member.memberId" class="attendance-row" :class="{ present: member.present }">
              <span class="attendance-avatar">
                <img v-if="member.photo" :src="member.photo" :alt="`Photo de ${member.firstName}`" />
                <template v-else>{{ initials(member) }}</template>
              </span>
              <div class="attendance-member-copy">
                <strong>{{ member.lastName }} {{ member.firstName }}</strong>
                <small>{{ [member.currentGrade, member.phone].filter(Boolean).join(' · ') || 'Aucun grade renseigné' }}</small>
              </div>
              <label class="attendance-toggle">
                <input type="checkbox" :checked="member.present" :aria-label="`${member.present ? 'Retirer la présence de' : 'Marquer présent'} ${member.firstName} ${member.lastName}`" @change="changerPresence(member, $event)" />
                <span>{{ member.present ? 'Présent' : 'Absent' }}</span>
              </label>
            </article>
          </div>
          <div v-else class="empty-state compact attendance-empty">
            <strong>{{ attendanceMembers.length ? 'Aucun membre ne correspond.' : 'Aucun membre dans le club.' }}</strong>
            <span>{{ attendanceMembers.length ? 'Modifiez la recherche ou les filtres.' : 'Ajoutez des membres avant de prendre les présences.' }}</span>
          </div>
        </template>
        <p v-else class="attendance-hint">Les membres non cochés seront comptés comme absents.</p>
        </section>

        <div class="training-list-heading">
        <h3>Programme de la séance</h3>
        <ion-button size="small" @click="ouvrirNouvelExercice">
          <ion-icon slot="start" :icon="addOutline" /><span>Activité</span>
        </ion-button>
        </div>
        <div v-if="trainingDay.exercises.length" class="training-list">
        <article v-for="exercise in trainingDay.exercises" :key="exercise.id" class="exercise-card" :class="{ completed: exercise.completed }">
          <div class="exercise-topline">
            <div class="exercise-time">
              <ion-icon :icon="timeOutline" />
              <strong>{{ exercise.startTime }}<template v-if="exercise.endTime"> – {{ exercise.endTime }}</template></strong>
            </div>
            <div class="agenda-actions">
              <ion-button fill="clear" aria-label="Modifier l’activité" @click="ouvrirEditionExercice(exercise)">
                <ion-icon slot="icon-only" :icon="createOutline" />
              </ion-button>
              <ion-button fill="clear" color="danger" aria-label="Supprimer l’activité" @click="confirmerSuppressionExercice(exercise)">
                <ion-icon slot="icon-only" :icon="trashOutline" />
              </ion-button>
            </div>
          </div>
          <h4>{{ exercise.title }}</h4>
          <p v-if="exercise.details" class="exercise-details">{{ exercise.details }}</p>
          <label class="exercise-complete">
            <input type="checkbox" :checked="exercise.completed" @change="basculerTermine(exercise, $event)" />
            <span>{{ exercise.completed ? 'Exercice terminé' : 'Marquer comme terminé' }}</span>
          </label>
          <div class="exercise-timer">
            <div class="timer-display">
              <span class="timer-label">{{ timerState(exercise).mode === 'countdown' ? 'Temps restant' : 'Temps écoulé' }}</span>
              <strong>{{ afficherChrono(exercise) }}</strong>
              <small v-if="timerState(exercise).mode === 'countdown'">Durée prévue : {{ exercise.durationMinutes }} min</small>
            </div>
            <div class="timer-mode-switch" role="group" :aria-label="`Mode chrono pour ${exercise.title}`">
              <button :class="{ active: timerState(exercise).mode === 'countdown' }" @click="choisirModeChrono(exercise, 'countdown')">Compte à rebours</button>
              <button :class="{ active: timerState(exercise).mode === 'stopwatch' }" @click="choisirModeChrono(exercise, 'stopwatch')">Chronomètre</button>
            </div>
            <div class="timer-controls">
              <ion-button size="small" @click="basculerChrono(exercise)">
                <ion-icon slot="start" :icon="timerState(exercise).running ? pauseOutline : playOutline" />
                {{ timerState(exercise).running ? 'Pause' : timerState(exercise).hasStarted ? 'Reprendre' : 'Démarrer' }}
              </ion-button>
              <ion-button size="small" fill="clear" aria-label="Réinitialiser le chronomètre" @click="reinitialiserChrono(exercise)">
                <ion-icon slot="icon-only" :icon="refreshOutline" />
              </ion-button>
              <span v-if="timerState(exercise).finished" class="timer-finished">Temps écoulé</span>
            </div>
          </div>
        </article>
        <button class="add-exercise-card" @click="ouvrirNouvelExercice">
          <ion-icon :icon="addOutline" /><span>Ajouter une activité à cette séance</span>
        </button>
        </div>
        <div v-else class="empty-state exercise-empty">
          <strong>Aucune activité planifiée.</strong>
          <span>Ajoutez par exemple un assouplissement, une technique ou un tul.</span>
          <ion-button @click="ouvrirNouvelExercice">Ajouter la première activité</ion-button>
        </div>
      </template>
      <div v-else class="empty-state training-empty">
        <ion-icon :icon="barbellOutline" />
        <strong>Aucun entraînement planifié pour cette date.</strong>
        <span>Créez un programme, puis ajoutez autant d’activités que nécessaire avec leurs horaires, détails et chronomètres.</span>
        <ion-button @click="ouvrirNouveauJour">Planifier un entraînement</ion-button>
      </div>
    </template>

    <ion-modal :is-open="dayEditorOpen" @didDismiss="dayEditorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="dayEditorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingDayId ? 'Modifier le programme' : 'Nouvel entraînement' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="enregistrerJour">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="schedule-form" @submit.prevent="enregistrerJour">
          <div class="field"><label for="trainingDate">Date *</label><input id="trainingDate" v-model="dayForm.date" type="date" required /></div>
          <div class="field"><label for="trainingTitle">Nom de la séance *</label><input id="trainingTitle" v-model="dayForm.title" required placeholder="Ex. Entraînement du samedi" /></div>
          <div class="field"><label for="trainingNotes">Notes de séance</label><textarea id="trainingNotes" v-model="dayForm.notes" rows="4" placeholder="Objectifs ou informations utiles…" /></div>
          <ion-button type="submit" expand="block">Enregistrer le programme</ion-button>
        </form>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="exerciseEditorOpen" @didDismiss="exerciseEditorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="exerciseEditorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingExerciseId ? 'Modifier l’activité' : 'Nouvelle activité' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="enregistrerExercice">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="schedule-form" @submit.prevent="enregistrerExercice">
          <div class="field"><label for="exerciseTitle">Nom de l’activité *</label><input id="exerciseTitle" v-model="exerciseForm.title" required placeholder="Ex. Assouplissement" /></div>
          <div class="form-pair">
            <div class="field"><label for="exerciseStart">Début *</label><input id="exerciseStart" v-model="exerciseForm.startTime" type="time" required @change="actualiserDuree" /></div>
            <div class="field"><label for="exerciseEnd">Fin</label><input id="exerciseEnd" v-model="exerciseForm.endTime" type="time" @change="actualiserDuree" /></div>
          </div>
          <div class="field">
            <label for="exerciseDuration">Durée du compte à rebours (minutes) *</label>
            <input id="exerciseDuration" v-model.number="exerciseForm.durationMinutes" type="number" min="1" max="720" required />
            <small class="field-hint">Calculée depuis les horaires quand une heure de fin est renseignée.</small>
          </div>
          <div class="field"><label for="exerciseDetails">Détails</label><textarea id="exerciseDetails" v-model="exerciseForm.details" rows="5" placeholder="Déroulement, consignes, matériel…" /></div>
          <ion-button type="submit" expand="block">Enregistrer l’activité</ion-button>
        </form>
      </ion-content>
    </ion-modal>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonSearchbar, IonTitle,
  IonToolbar, alertController, toastController,
} from '@ionic/vue';
import {
  addOutline, barbellOutline, calendarOutline, createOutline, pauseOutline, peopleOutline,
  playOutline, refreshOutline, timeOutline, trashOutline,
} from 'ionicons/icons';
import * as store from '../database';
import type {
  TrainingAttendanceMember, TrainingDay, TrainingDayInput, TrainingExercise, TrainingExerciseInput,
} from '../types';

type TimerMode = 'countdown' | 'stopwatch';
interface ExerciseTimer {
  mode: TimerMode;
  remainingSeconds: number;
  elapsedSeconds: number;
  running: boolean;
  hasStarted: boolean;
  finished: boolean;
  intervalId?: number;
}

function localDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const selectedDate = ref(localDateString());
const trainingDays = ref<TrainingDay[]>([]);
const trainingDay = ref<TrainingDay | null>(null);
const loading = ref(true);
const loadError = ref('');
const dayEditorOpen = ref(false);
const exerciseEditorOpen = ref(false);
const editingDayId = ref<string | undefined>();
const editingExerciseId = ref<string | undefined>();
const dayForm = ref<TrainingDayInput>(emptyDay(selectedDate.value));
const exerciseForm = ref<TrainingExerciseInput>(emptyExercise(''));
const timers = reactive(new Map<string, ExerciseTimer>());
const attendanceOpen = ref(false);
const attendanceMembers = ref<TrainingAttendanceMember[]>([]);
const attendanceSearch = ref('');
const gradeFilter = ref('all');
const presenceFilter = ref<'all' | 'present' | 'absent'>('all');

const completedCount = computed(() => trainingDay.value?.exercises.filter((exercise) => exercise.completed).length ?? 0);
const presentCount = computed(() => attendanceMembers.value.filter((member) => member.present).length);
const absentCount = computed(() => attendanceMembers.value.length - presentCount.value);
const attendanceGrades = computed(() => [...new Set(
  attendanceMembers.value.map((member) => member.currentGrade).filter((grade): grade is string => Boolean(grade)),
)].sort((first, second) => first.localeCompare(second, 'fr')));
const filteredAttendance = computed(() => {
  const terms = attendanceSearch.value.trim().toLocaleLowerCase('fr').split(/\s+/).filter(Boolean);
  return attendanceMembers.value.filter((member) => {
    const searchable = `${member.firstName} ${member.lastName} ${member.phone} ${member.currentGrade ?? ''}`.toLocaleLowerCase('fr');
    const matchesTerms = terms.every((term) => searchable.includes(term));
    const matchesGrade = gradeFilter.value === 'all' || member.currentGrade === gradeFilter.value;
    const matchesPresence = presenceFilter.value === 'all'
      || (presenceFilter.value === 'present' ? member.present : !member.present);
    return matchesTerms && matchesGrade && matchesPresence;
  });
});
const progressPercent = computed(() => {
  const total = trainingDay.value?.exercises.length ?? 0;
  return total ? Math.round((completedCount.value / total) * 100) : 0;
});

function emptyDay(date: string): TrainingDayInput {
  return { date, title: 'Entraînement Taekwondo', notes: '' };
}

function emptyExercise(trainingDayId: string): TrainingExerciseInput {
  return {
    trainingDayId,
    title: '',
    startTime: '08:00',
    endTime: '',
    durationMinutes: 30,
    details: '',
    completed: false,
  };
}

function formatLongDate(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(`${date}T12:00:00`));
}

function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(`${date}T12:00:00`));
}

function initials(member: Pick<TrainingAttendanceMember, 'firstName' | 'lastName'>): string {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toLocaleUpperCase('fr');
}

function notifier(message: string, color: 'success' | 'danger' = 'success'): Promise<void> {
  return toastController.create({ message, duration: 2200, position: 'top', color })
    .then((toast) => toast.present());
}

async function chargerJour(preferredId?: string): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    stopAllTimers();
    timers.clear();
    const previousId = preferredId
      ?? (trainingDay.value?.date === selectedDate.value ? trainingDay.value.id : undefined);
    trainingDays.value = await store.listTrainingDays(selectedDate.value);
    trainingDay.value = trainingDays.value.find((day) => day.id === previousId)
      ?? trainingDays.value[0]
      ?? null;
    attendanceOpen.value = false;
    attendanceMembers.value = [];
    if (trainingDay.value) {
      const roster = await store.listTrainingAttendance(trainingDay.value.id);
      if (roster.some((member) => member.tracked)) {
        attendanceMembers.value = await store.listTrainingAttendance(trainingDay.value.id, true);
        attendanceOpen.value = true;
      }
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Erreur inconnue.';
    console.error('Échec du chargement du programme d’entraînement.', error);
  } finally {
    loading.value = false;
  }
}

async function ouvrirFeuillePresence(): Promise<void> {
  if (!trainingDay.value) return;
  try {
    attendanceMembers.value = await store.listTrainingAttendance(trainingDay.value.id, true);
    attendanceOpen.value = true;
    attendanceSearch.value = '';
    gradeFilter.value = 'all';
    presenceFilter.value = 'all';
  } catch (error) {
    console.error('Échec de l’ouverture de la feuille de présence.', error);
    await notifier('Impossible de charger la feuille de présence.', 'danger');
  }
}

async function changerPresence(member: TrainingAttendanceMember, event: Event): Promise<void> {
  if (!(event.target instanceof HTMLInputElement) || !trainingDay.value) return;
  const previous = member.present;
  member.present = event.target.checked;
  try {
    await store.setTrainingAttendance(trainingDay.value.id, member.memberId, member.present);
  } catch (error) {
    member.present = previous;
    event.target.checked = previous;
    console.error('Échec de la mise à jour de la présence.', error);
    await notifier('Impossible d’enregistrer cette présence.', 'danger');
  }
}

function ouvrirNouveauJour(): void {
  editingDayId.value = undefined;
  dayForm.value = emptyDay(selectedDate.value);
  dayEditorOpen.value = true;
}

function ouvrirEditionJour(): void {
  if (!trainingDay.value) return;
  editingDayId.value = trainingDay.value.id;
  dayForm.value = {
    date: trainingDay.value.date,
    title: trainingDay.value.title,
    notes: trainingDay.value.notes,
  };
  dayEditorOpen.value = true;
}

async function enregistrerJour(): Promise<void> {
  if (!dayForm.value.date || !dayForm.value.title.trim()) {
    await notifier('Indiquez la date et le nom de la séance.', 'danger');
    return;
  }
  try {
    const savedDate = dayForm.value.date;
    const savedId = await store.saveTrainingDay(dayForm.value, editingDayId.value);
    selectedDate.value = savedDate;
    dayEditorOpen.value = false;
    await chargerJour(savedId);
    await notifier(editingDayId.value ? 'Programme mis à jour.' : 'Entraînement planifié.');
  } catch (error) {
    console.error('Échec de l’enregistrement du programme.', error);
    await notifier('Un programme existe peut-être déjà à cette date.', 'danger');
  }
}

async function confirmerSuppressionJour(): Promise<void> {
  if (!trainingDay.value) return;
  const day = trainingDay.value;
  const alert = await alertController.create({
    header: 'Supprimer ce programme ?',
    message: 'Le programme et toutes ses activités seront supprimés.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void supprimerJour(day); } },
    ],
  });
  await alert.present();
}

async function supprimerJour(day: TrainingDay): Promise<void> {
  try {
    stopAllTimers();
    await store.deleteTrainingDay(day.id);
    await chargerJour();
    await notifier('Programme supprimé.');
  } catch (error) {
    console.error('Échec de la suppression du programme.', error);
    await notifier('Suppression du programme impossible.', 'danger');
  }
}

function ouvrirNouvelExercice(): void {
  if (!trainingDay.value) return;
  editingExerciseId.value = undefined;
  exerciseForm.value = emptyExercise(trainingDay.value.id);
  exerciseEditorOpen.value = true;
}

function ouvrirEditionExercice(exercise: TrainingExercise): void {
  editingExerciseId.value = exercise.id;
  exerciseForm.value = {
    trainingDayId: exercise.trainingDayId,
    title: exercise.title,
    startTime: exercise.startTime,
    endTime: exercise.endTime,
    durationMinutes: exercise.durationMinutes,
    details: exercise.details,
    completed: exercise.completed,
  };
  exerciseEditorOpen.value = true;
}

function actualiserDuree(): void {
  const { startTime, endTime } = exerciseForm.value;
  if (!startTime || !endTime) return;
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);
  const duration = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  if (duration > 0) exerciseForm.value.durationMinutes = duration;
}

async function enregistrerExercice(): Promise<void> {
  const exercise = exerciseForm.value;
  if (!exercise.title.trim() || !exercise.startTime
    || !Number.isInteger(exercise.durationMinutes)
    || exercise.durationMinutes < 1 || exercise.durationMinutes > 720) {
    await notifier('Vérifiez le nom, l’heure et la durée de l’activité.', 'danger');
    return;
  }
  if (exercise.endTime && exercise.endTime <= exercise.startTime) {
    await notifier('L’heure de fin doit être après l’heure de début.', 'danger');
    return;
  }
  try {
    await store.saveTrainingExercise(exercise, editingExerciseId.value);
    exerciseEditorOpen.value = false;
    await chargerJour();
    await notifier(editingExerciseId.value ? 'Activité mise à jour.' : 'Activité ajoutée.');
  } catch (error) {
    console.error('Échec de l’enregistrement de l’activité.', error);
    await notifier('Enregistrement de l’activité impossible.', 'danger');
  }
}

async function confirmerSuppressionExercice(exercise: TrainingExercise): Promise<void> {
  const alert = await alertController.create({
    header: `Supprimer « ${exercise.title} » ?`,
    message: 'Cette activité sera retirée du programme.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void supprimerExercice(exercise); } },
    ],
  });
  await alert.present();
}

async function supprimerExercice(exercise: TrainingExercise): Promise<void> {
  try {
    arreterChrono(exercise.id);
    await store.deleteTrainingExercise(exercise.id);
    await chargerJour();
    await notifier('Activité supprimée.');
  } catch (error) {
    console.error('Échec de la suppression de l’activité.', error);
    await notifier('Suppression de l’activité impossible.', 'danger');
  }
}

async function basculerTermine(exercise: TrainingExercise, event: Event): Promise<void> {
  if (!(event.target instanceof HTMLInputElement)) return;
  const previous = exercise.completed;
  exercise.completed = event.target.checked;
  if (exercise.completed) arreterChrono(exercise.id);
  try {
    await store.saveTrainingExercise({
      trainingDayId: exercise.trainingDayId,
      title: exercise.title,
      startTime: exercise.startTime,
      endTime: exercise.endTime,
      durationMinutes: exercise.durationMinutes,
      details: exercise.details,
      completed: exercise.completed,
    }, exercise.id);
    await chargerJour();
  } catch (error) {
    exercise.completed = previous;
    event.target.checked = previous;
    console.error('Échec de la mise à jour de l’état de l’activité.', error);
    await notifier('Impossible de mettre à jour le statut.', 'danger');
  }
}

function timerState(exercise: TrainingExercise): ExerciseTimer {
  let timer = timers.get(exercise.id);
  if (!timer) {
    timer = {
      mode: 'countdown',
      remainingSeconds: exercise.durationMinutes * 60,
      elapsedSeconds: 0,
      running: false,
      hasStarted: false,
      finished: false,
    };
    timers.set(exercise.id, timer);
  }
  return timer;
}

function formatClock(seconds: number): string {
  const safeSeconds = Math.max(0, seconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainder = safeSeconds % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

function afficherChrono(exercise: TrainingExercise): string {
  const timer = timerState(exercise);
  return formatClock(timer.mode === 'countdown' ? timer.remainingSeconds : timer.elapsedSeconds);
}

function arreterChrono(id: string): void {
  const timer = timers.get(id);
  if (!timer) return;
  if (timer.intervalId !== undefined) window.clearInterval(timer.intervalId);
  timer.intervalId = undefined;
  timer.running = false;
}

function basculerChrono(exercise: TrainingExercise): void {
  const timer = timerState(exercise);
  if (timer.running) {
    arreterChrono(exercise.id);
    return;
  }
  if (timer.mode === 'countdown' && timer.remainingSeconds <= 0) {
    timer.remainingSeconds = exercise.durationMinutes * 60;
    timer.finished = false;
  }
  timer.running = true;
  timer.hasStarted = true;
  timer.intervalId = window.setInterval(() => {
    if (timer.mode === 'countdown') {
      if (timer.remainingSeconds <= 1) {
        timer.remainingSeconds = 0;
        timer.finished = true;
        arreterChrono(exercise.id);
      } else {
        timer.remainingSeconds -= 1;
      }
    } else {
      timer.elapsedSeconds += 1;
    }
  }, 1000);
}

function choisirModeChrono(exercise: TrainingExercise, mode: TimerMode): void {
  const timer = timerState(exercise);
  arreterChrono(exercise.id);
  timer.mode = mode;
  timer.remainingSeconds = exercise.durationMinutes * 60;
  timer.elapsedSeconds = 0;
  timer.hasStarted = false;
  timer.finished = false;
}

function reinitialiserChrono(exercise: TrainingExercise): void {
  const timer = timerState(exercise);
  arreterChrono(exercise.id);
  timer.remainingSeconds = exercise.durationMinutes * 60;
  timer.elapsedSeconds = 0;
  timer.hasStarted = false;
  timer.finished = false;
}

function stopAllTimers(): void {
  for (const id of timers.keys()) arreterChrono(id);
}

onMounted(chargerJour);
onBeforeUnmount(stopAllTimers);
</script>
