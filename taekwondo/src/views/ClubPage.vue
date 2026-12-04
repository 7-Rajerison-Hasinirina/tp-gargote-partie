<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <div slot="start" class="club-brand">
          <img src="/images/club-faneva-logo.png" alt="Logo du Club Faneva" />
          <span>Club <strong>Faneva</strong><small>TAEKWONDO ITF</small></span>
        </div>
        <ion-buttons slot="end">
          <ion-button v-if="activeTab === 'members'" aria-label="Ajouter un membre" @click="ouvrirNouveauMembre">
            <ion-icon slot="icon-only" :icon="personAddOutline" />
          </ion-button>
          <ion-button v-else-if="activeTab === 'grades'" aria-label="Ajouter un grade" @click="ouvrirNouveauGrade">
            <ion-icon slot="icon-only" :icon="addOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="club-header">
        <div class="club-header-copy">
          <p class="eyebrow">Club Faneva · Taekwondo ITF</p>
          <h1>{{ tabHeadings[activeTab] }}</h1>
        </div>
      </div>

      <main class="page-content">
        <div v-if="loading" class="empty-state">Ouverture de la base de données SQLite…</div>
        <div v-else-if="databaseError" class="empty-state">
          <strong>La base locale n’a pas pu être ouverte.</strong>
          <p>{{ databaseError }}</p>
          <ion-button @click="charger">Réessayer</ion-button>
        </div>
        <template v-else-if="activeTab === 'members'">
          <div class="stats-row">
            <div class="stat-card"><strong>{{ members.length }}</strong><span>Pratiquants</span></div>
            <div class="stat-card"><strong>{{ grades.length }}</strong><span>Grades référencés</span></div>
          </div>

          <ion-searchbar v-model="search" class="search-box" placeholder="Rechercher un membre" />
          <div class="filter-scroll" aria-label="Filtrer par grade">
            <button class="filter-chip" :class="{ active: selectedGradeFilter === 'all' }" @click="selectedGradeFilter = 'all'">
              Tous
            </button>
            <button
              v-for="grade in grades"
              :key="grade.id"
              class="filter-chip"
              :class="{ active: selectedGradeFilter === grade.id }"
              @click="selectedGradeFilter = grade.id"
            >
              {{ grade.name }}
            </button>
            <button class="filter-chip" :class="{ active: selectedGradeFilter === 'none' }" @click="selectedGradeFilter = 'none'">
              Sans grade
            </button>
          </div>

          <div class="section-heading">
            <h2>Membres</h2>
            <ion-button size="small" fill="clear" @click="ouvrirNouveauMembre">
              <ion-icon slot="start" :icon="addOutline" />Ajouter
            </ion-button>
          </div>

          <div v-if="filteredMembers.length" class="member-list">
            <button
              v-for="member in filteredMembers"
              :key="member.id"
              class="member-card"
              :style="memberCardStyle(member.id)"
              @click="ouvrirFiche(member)"
            >
              <span class="avatar">
                <img v-if="member.photo" :src="member.photo" :alt="`Photo de ${member.firstName}`" />
                <template v-else>{{ initials(member) }}</template>
              </span>
              <span class="member-copy">
                <strong>{{ member.lastName }} {{ member.firstName }}</strong>
                <small>{{ member.birthDate ? ageLabel(member.birthDate) : 'Date de naissance non renseignée' }}</small>
              </span>
              <span class="belt-badge">
                <span v-if="currentGrade(member.id)" class="belt-swatch" :style="beltStyle(currentGrade(member.id)!)" />
                {{ currentGrade(member.id)?.gradeName ?? 'Sans grade' }}
              </span>
            </button>
          </div>
          <div v-else class="empty-state">
            <strong>{{ members.length ? 'Aucun résultat.' : 'Le club commence ici.' }}</strong>
            <span>{{ members.length ? 'Essayez un autre nom ou un autre grade.' : 'Ajoutez un membre pour créer sa fiche.' }}</span>
          </div>
        </template>

        <template v-else-if="activeTab === 'grades'">
          <div class="section-heading">
            <div>
              <h2>Référentiel des ceintures</h2>
              <small>Du 10e Keup au 9e Dan</small>
            </div>
            <ion-button size="small" fill="clear" @click="ouvrirNouveauGrade">
              <ion-icon slot="start" :icon="addOutline" />Ajouter
            </ion-button>
          </div>
          <div class="grade-list">
            <div v-for="grade in grades" :key="grade.id" class="grade-row">
              <span class="belt-swatch" :style="beltStyle(grade)" />
              <span class="grade-name">{{ grade.name }}</span>
              <small>Rang {{ grade.rank }}</small>
              <span class="grade-actions">
                <ion-button fill="clear" size="small" :aria-label="`Modifier ${grade.name}`" @click="ouvrirEditionGrade(grade)">
                  <ion-icon slot="icon-only" :icon="createOutline" />
                </ion-button>
                <ion-button fill="clear" size="small" color="danger" :aria-label="`Supprimer ${grade.name}`" @click="confirmerSuppressionGrade(grade)">
                  <ion-icon slot="icon-only" :icon="trashOutline" />
                </ion-button>
              </span>
            </div>
          </div>
        </template>
        <TheoryPage v-else-if="activeTab === 'theory'" />
        <AgendaPage v-else-if="activeTab === 'agenda'" />
        <TrainingPage v-else />
      </main>
    </ion-content>

    <nav class="bottom-tabs" aria-label="Navigation principale">
      <button class="tab-button" :class="{ active: activeTab === 'members' }" @click="activeTab = 'members'">
        <ion-icon :icon="peopleOutline" /><span>Membres</span>
      </button>
      <button class="tab-button" :class="{ active: activeTab === 'grades' }" @click="activeTab = 'grades'">
        <ion-icon :icon="ribbonOutline" /><span>Grades</span>
      </button>
      <button class="tab-button" :class="{ active: activeTab === 'theory' }" @click="activeTab = 'theory'">
        <ion-icon :icon="bookOutline" /><span>Théorie</span>
      </button>
      <button class="tab-button" :class="{ active: activeTab === 'agenda' }" @click="activeTab = 'agenda'">
        <ion-icon :icon="calendarOutline" /><span>Agenda</span>
      </button>
      <button class="tab-button" :class="{ active: activeTab === 'training' }" @click="activeTab = 'training'">
        <ion-icon :icon="barbellOutline" /><span>Entraînement</span>
      </button>
    </nav>

    <ion-modal :is-open="memberEditorOpen" @didDismiss="memberEditorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="memberEditorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingMemberId ? 'Modifier le membre' : 'Nouveau membre' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="enregistrerMembre">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="form-grid" @submit.prevent="enregistrerMembre">
          <div class="field"><label for="firstName">Prénom *</label><input id="firstName" v-model="memberForm.firstName" required autocomplete="given-name" /></div>
          <div class="field"><label for="lastName">Nom *</label><input id="lastName" v-model="memberForm.lastName" required autocomplete="family-name" /></div>
          <div class="field"><label for="birthDate">Date de naissance</label><input id="birthDate" v-model="memberForm.birthDate" type="date" /></div>
          <div class="field"><label for="phone">Téléphone</label><input id="phone" v-model="memberForm.phone" type="tel" autocomplete="tel" /></div>
          <div class="field wide"><label for="address">Adresse</label><textarea id="address" v-model="memberForm.address" autocomplete="street-address" /></div>
          <div class="field"><label for="fatherName">Nom du père</label><input id="fatherName" v-model="memberForm.fatherName" /></div>
          <div class="field"><label for="motherName">Nom de la mère</label><input id="motherName" v-model="memberForm.motherName" /></div>
          <div class="field wide">
            <label for="photo">Photo du membre</label>
            <div class="photo-row">
              <img v-if="memberForm.photo" class="photo-preview" :src="memberForm.photo" alt="Aperçu de la photo" />
              <input id="photo" type="file" accept="image/*" @change="chargerPhoto" />
              <ion-button v-if="memberForm.photo" fill="clear" color="danger" @click="memberForm.photo = ''">Retirer</ion-button>
            </div>
          </div>
          <div class="field wide"><ion-button type="submit" expand="block">Enregistrer la fiche</ion-button></div>
        </form>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="Boolean(selectedMember)" @didDismiss="fermerFiche">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="fermerFiche">Fermer</ion-button></ion-buttons>
          <ion-title>Fiche membre</ion-title>
          <ion-buttons slot="end">
            <ion-button aria-label="Exporter la fiche PDF" @click="exporterFiche"><ion-icon slot="icon-only" :icon="downloadOutline" /></ion-button>
            <ion-button aria-label="Modifier le membre" @click="editerMembre"><ion-icon slot="icon-only" :icon="createOutline" /></ion-button>
            <ion-button aria-label="Supprimer le membre" color="danger" @click="confirmerSuppressionMembre"><ion-icon slot="icon-only" :icon="trashOutline" /></ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content v-if="selectedMember">
        <div class="modal-body">
          <div class="profile-top">
            <span class="avatar">
              <img v-if="selectedMember.photo" :src="selectedMember.photo" :alt="`Photo de ${selectedMember.firstName}`" />
              <template v-else>{{ initials(selectedMember) }}</template>
            </span>
            <div>
              <h2>{{ selectedMember.lastName }} {{ selectedMember.firstName }}</h2>
              <p>{{ currentGrade(selectedMember.id)?.gradeName ?? 'Aucun grade enregistré' }}</p>
            </div>
          </div>

          <h3 class="section-label">Informations personnelles</h3>
          <div class="info-grid">
            <div class="info-item"><small>Date de naissance</small><span>{{ formatDate(selectedMember.birthDate) }}</span></div>
            <div class="info-item"><small>Téléphone</small><span>{{ selectedMember.phone || '—' }}</span></div>
            <div class="info-item"><small>Adresse</small><span>{{ selectedMember.address || '—' }}</span></div>
            <div class="info-item"><small>Père</small><span>{{ selectedMember.fatherName || '—' }}</span></div>
            <div class="info-item"><small>Mère</small><span>{{ selectedMember.motherName || '—' }}</span></div>
          </div>

          <div class="section-heading">
            <h3 class="section-label">Parcours de grades</h3>
            <ion-button size="small" fill="clear" @click="preparerNouveauGradeMembre">Ajouter</ion-button>
          </div>
          <div v-if="historyFormVisible" class="grade-editor-form card-panel">
            <div class="field">
              <label for="historyGrade">Grade</label>
              <select id="historyGrade" v-model="historyForm.gradeId">
                <option value="" disabled>Choisir un grade</option>
                <option v-for="grade in grades" :key="grade.id" :value="grade.id">{{ grade.name }}</option>
              </select>
            </div>
            <div class="field"><label for="historyDate">Date d’obtention</label><input id="historyDate" v-model="historyForm.obtainedAt" type="date" /></div>
            <div class="inline-actions">
              <ion-button fill="clear" @click="historyFormVisible = false">Annuler</ion-button>
              <ion-button size="small" @click="enregistrerGradeMembre">Enregistrer</ion-button>
            </div>
          </div>
          <div v-if="memberHistory.length">
            <div v-for="entry in memberHistory" :key="entry.id" class="history-item">
              <span class="belt-swatch" :style="beltStyle(entry)" />
              <div v-if="historyEditId !== entry.id">
                <strong>{{ entry.gradeName }}</strong>
                <small>{{ formatDate(entry.obtainedAt) }}</small>
              </div>
              <template v-else>
                <select v-model="historyForm.gradeId" class="history-select">
                  <option v-for="grade in grades" :key="grade.id" :value="grade.id">{{ grade.name }}</option>
                </select>
                <input v-model="historyForm.obtainedAt" class="history-date" type="date" />
              </template>
              <div class="inline-actions">
                <template v-if="historyEditId === entry.id">
                  <ion-button fill="clear" size="small" @click="enregistrerGradeMembre">OK</ion-button>
                  <ion-button fill="clear" size="small" @click="historyEditId = null">×</ion-button>
                </template>
                <template v-else>
                  <ion-button fill="clear" size="small" :aria-label="`Modifier ${entry.gradeName}`" @click="editerGradeMembre(entry)">
                    <ion-icon slot="icon-only" :icon="createOutline" />
                  </ion-button>
                  <ion-button fill="clear" size="small" color="danger" :aria-label="`Supprimer ${entry.gradeName}`" @click="supprimerGradeMembre(entry)">
                    <ion-icon slot="icon-only" :icon="trashOutline" />
                  </ion-button>
                </template>
              </div>
            </div>
          </div>
          <div v-else class="empty-state compact">Aucun grade renseigné pour ce membre.</div>

          <h3 class="section-label">Présences aux entraînements</h3>
          <template v-if="memberAttendance.length">
            <div class="profile-attendance-stats">
              <div><strong>{{ memberAttendanceStats.present }}</strong><span>Présences</span></div>
              <div><strong>{{ memberAttendanceStats.absent }}</strong><span>Absences</span></div>
              <div><strong>{{ memberAttendanceStats.rate }}%</strong><span>Taux de présence</span></div>
            </div>
            <p class="attendance-profile-hint">Statistiques calculées sur les séances pour lesquelles la feuille de présence a été ouverte.</p>
            <section v-for="group in memberAttendanceByMonth" :key="group.key" class="profile-attendance-month">
              <h4>{{ group.label }}</h4>
              <div v-for="entry in group.entries" :key="entry.trainingDayId" class="profile-attendance-row">
                <div><strong>{{ entry.trainingTitle }}</strong><small>{{ formatDate(entry.date) }}</small></div>
                <span class="attendance-status" :class="{ present: entry.present }">{{ entry.present ? 'Présent' : 'Absent' }}</span>
              </div>
            </section>
          </template>
          <div v-else class="empty-state compact">Aucune présence enregistrée pour ce membre.</div>

          <h3 class="section-label">Notes privées</h3>
          <div class="notes-box">
            <textarea v-model="noteDraft" aria-label="Nouvelle note" placeholder="Ajouter une note sur ce membre…" />
            <div class="inline-actions"><ion-button size="small" @click="enregistrerNote()">Ajouter une note</ion-button></div>
          </div>
          <div v-for="note in memberNotes" :key="note.id" class="note-item">
            <div v-if="editingNoteId !== note.id">
              <strong>{{ note.content }}</strong><small>{{ formatDateTime(note.createdAt) }}</small>
            </div>
            <div v-else class="field"><textarea v-model="noteDraft" aria-label="Modifier la note" /></div>
            <div class="inline-actions">
              <template v-if="editingNoteId === note.id">
                <ion-button fill="clear" size="small" @click="enregistrerNote(note.id)">OK</ion-button>
                <ion-button fill="clear" size="small" @click="editingNoteId = null; noteDraft = ''">×</ion-button>
              </template>
              <template v-else>
                <ion-button fill="clear" size="small" :aria-label="`Modifier la note ${note.content}`" @click="editerNote(note)">
                  <ion-icon slot="icon-only" :icon="createOutline" />
                </ion-button>
                <ion-button fill="clear" size="small" color="danger" aria-label="Supprimer la note" @click="supprimerNote(note)">
                  <ion-icon slot="icon-only" :icon="trashOutline" />
                </ion-button>
              </template>
            </div>
          </div>
        </div>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="gradeEditorOpen" @didDismiss="gradeEditorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="gradeEditorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingGradeId ? 'Modifier le grade' : 'Nouveau grade' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="enregistrerGrade">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="grade-editor-form" @submit.prevent="enregistrerGrade">
          <div class="field"><label for="gradeName">Nom du grade</label><input id="gradeName" v-model="gradeForm.name" required placeholder="Ex. 10e Keup" /></div>
          <div class="field"><label for="gradeRank">Rang (1 = débutant)</label><input id="gradeRank" v-model.number="gradeForm.rank" type="number" min="1" required /></div>
          <div class="field"><label for="beltColor">Couleur de ceinture</label><input id="beltColor" v-model="gradeForm.beltColor" type="color" /></div>
          <div class="field">
            <label for="stripeColor">Barrette (facultatif)</label>
            <select id="stripeColor" v-model="gradeForm.stripeColor">
              <option value="">Aucune</option>
              <option value="#f4f4ef">Blanche</option>
              <option value="#f4c542">Jaune</option>
              <option value="#31956a">Verte</option>
              <option value="#3284cc">Bleue</option>
              <option value="#dc514b">Rouge</option>
              <option value="#22252c">Noire</option>
            </select>
          </div>
          <ion-button type="submit" expand="block">Enregistrer le grade</ion-button>
        </form>
      </ion-content>
    </ion-modal>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonPage,
  IonSearchbar, IonTitle, IonToolbar, alertController, toastController,
} from '@ionic/vue';
import {
  addOutline, barbellOutline, bookOutline, calendarOutline, createOutline, downloadOutline,
  peopleOutline, personAddOutline, ribbonOutline, trashOutline,
} from 'ionicons/icons';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import * as store from '../database';
import AgendaPage from './AgendaPage.vue';
import TheoryPage from './TheoryPage.vue';
import TrainingPage from './TrainingPage.vue';
import type {
  Grade, GradeHistory, GradeInput, Member, MemberAttendance, MemberInput, MemberNote,
} from '../types';

const activeTab = ref<'members' | 'grades' | 'theory' | 'agenda' | 'training'>('members');
const tabHeadings: Record<typeof activeTab.value, string> = {
  members: 'Le Taekwondo ITF nous rassemble.',
  grades: 'Les grades du Taekwondo ITF.',
  theory: 'La théorie du Taekwondo ITF.',
  agenda: 'L’agenda du Club Faneva.',
  training: 'Les entraînements du Club Faneva.',
};
const loading = ref(true);
const databaseError = ref('');
const members = ref<Member[]>([]);
const grades = ref<Grade[]>([]);
const membersHistory = ref<Record<string, GradeHistory[]>>({});
const search = ref('');
const selectedGradeFilter = ref('all');
const selectedMember = ref<Member | null>(null);
const memberHistory = ref<GradeHistory[]>([]);
const memberNotes = ref<MemberNote[]>([]);
const memberAttendance = ref<MemberAttendance[]>([]);
const memberEditorOpen = ref(false);
const gradeEditorOpen = ref(false);
const editingMemberId = ref<string | undefined>();
const editingGradeId = ref<string | undefined>();
const historyEditId = ref<string | null>(null);
const historyFormVisible = ref(false);
const historyForm = ref({ gradeId: '', obtainedAt: new Date().toISOString().slice(0, 10) });
const noteDraft = ref('');
const editingNoteId = ref<string | null>(null);
const memberForm = ref<MemberInput>(emptyMember());
const gradeForm = ref<GradeInput>(emptyGrade());

function emptyMember(): MemberInput {
  return { firstName: '', lastName: '', birthDate: '', phone: '', address: '', fatherName: '', motherName: '', photo: '' };
}

function emptyGrade(): GradeInput {
  return { name: '', rank: grades.value.length + 1, beltColor: '#f4f4ef', stripeColor: '' };
}

const filteredMembers = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('fr');
  return members.value.filter((member) => {
    const matchesText = !term || `${member.firstName} ${member.lastName}`.toLocaleLowerCase('fr').includes(term);
    const current = currentGrade(member.id);
    const matchesGrade = selectedGradeFilter.value === 'all'
      || (selectedGradeFilter.value === 'none' ? !current : current?.gradeId === selectedGradeFilter.value);
    return matchesText && matchesGrade;
  });
});

const memberAttendanceStats = computed(() => {
  const total = memberAttendance.value.length;
  const present = memberAttendance.value.filter((entry) => entry.present).length;
  return {
    present,
    absent: total - present,
    rate: total ? Math.round((present / total) * 100) : 0,
  };
});

const memberAttendanceByMonth = computed(() => {
  const groups = new Map<string, { key: string; label: string; entries: MemberAttendance[] }>();
  for (const entry of memberAttendance.value) {
    const key = entry.date.slice(0, 7);
    let group = groups.get(key);
    if (!group) {
      const monthDate = new Date(`${key}-01T12:00:00`);
      group = {
        key,
        label: new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(monthDate),
        entries: [],
      };
      groups.set(key, group);
    }
    group.entries.push(entry);
  }
  return [...groups.values()];
});

function currentGrade(memberId: string): GradeHistory | undefined {
  return membersHistory.value[memberId]?.reduce<GradeHistory | undefined>(
    (current, entry) => !current
      || entry.obtainedAt > current.obtainedAt
      || (entry.obtainedAt === current.obtainedAt && entry.rank > current.rank) ? entry : current,
    undefined,
  );
}

function initials(member: Pick<Member, 'firstName' | 'lastName'>): string {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toLocaleUpperCase('fr');
}

function beltStyle(grade: Pick<Grade, 'beltColor' | 'stripeColor'>): Record<string, string> {
  const belt = grade.beltColor;
  const stripe = grade.stripeColor;
  return {
    background: stripe ? `linear-gradient(90deg, ${belt} 0 70%, ${stripe} 70% 82%, ${belt} 82% 100%)` : belt,
  };
}

function memberCardStyle(memberId: string): Record<string, string> {
  const grade = currentGrade(memberId);
  const belt = grade?.beltColor ?? '#cbd0d7';
  const accent = grade?.stripeColor ?? belt;
  return {
    background: `linear-gradient(#fff, #fff) padding-box, linear-gradient(120deg, ${belt}, ${accent} 58%, #e8e5df) border-box`,
    border: '2px solid transparent',
    boxShadow: `0 7px 18px ${belt}24`,
  };
}

function formatDate(value: string): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function ageLabel(birthDate: string): string {
  const date = new Date(`${birthDate}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  if (today.getMonth() < date.getMonth() || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())) age--;
  return `${formatDate(birthDate)} · ${age} ans`;
}

async function notify(message: string, color: 'success' | 'danger' = 'success'): Promise<void> {
  const toast = await toastController.create({ message, duration: 2200, position: 'top', color });
  await toast.present();
}

async function charger(): Promise<void> {
  loading.value = true;
  databaseError.value = '';
  try {
    await store.initializeDatabase();
    [members.value, grades.value] = await Promise.all([store.listMembers(), store.listGrades()]);
    const historyEntries = await Promise.all(members.value.map((member) => store.listMemberGrades(member.id)));
    membersHistory.value = Object.fromEntries(members.value.map((member, index) => [member.id, historyEntries[index]]));
  } catch (error) {
    databaseError.value = error instanceof Error ? error.message : 'Erreur inconnue de la base de données.';
    console.error('Échec de l’initialisation ou du chargement SQLite.', error);
  } finally {
    loading.value = false;
  }
}

async function refreshMemberDetails(memberId: string): Promise<void> {
  const [history, notes, attendance] = await Promise.all([
    store.listMemberGrades(memberId),
    store.listNotes(memberId),
    store.listMemberAttendance(memberId),
  ]);
  memberHistory.value = history;
  memberNotes.value = notes;
  memberAttendance.value = attendance;
  membersHistory.value = { ...membersHistory.value, [memberId]: history };
}

async function ouvrirFiche(member: Member): Promise<void> {
  selectedMember.value = member;
  noteDraft.value = '';
  editingNoteId.value = null;
  await refreshMemberDetails(member.id);
}

function fermerFiche(): void {
  selectedMember.value = null;
  memberAttendance.value = [];
  historyFormVisible.value = false;
  historyEditId.value = null;
}

function ouvrirNouveauMembre(): void {
  editingMemberId.value = undefined;
  memberForm.value = emptyMember();
  memberEditorOpen.value = true;
}

function editerMembre(): void {
  if (!selectedMember.value) return;
  editingMemberId.value = selectedMember.value.id;
  memberForm.value = {
    firstName: selectedMember.value.firstName,
    lastName: selectedMember.value.lastName,
    birthDate: selectedMember.value.birthDate,
    phone: selectedMember.value.phone,
    address: selectedMember.value.address,
    fatherName: selectedMember.value.fatherName,
    motherName: selectedMember.value.motherName,
    photo: selectedMember.value.photo,
  };
  fermerFiche();
  memberEditorOpen.value = true;
}

async function chargerPhoto(event: Event): Promise<void> {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    await notify('Choisissez un fichier image.', 'danger');
    return;
  }
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Lecture de la photo impossible.'));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const scale = Math.min(1, 720 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Impossible de préparer cette photo.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    memberForm.value.photo = canvas.toDataURL('image/jpeg', 0.78);
  } catch (error) {
    console.error('Échec du chargement de la photo.', error);
    await notify(error instanceof Error ? error.message : 'Chargement de la photo impossible.', 'danger');
  }
}

async function enregistrerMembre(): Promise<void> {
  if (!memberForm.value.firstName.trim() || !memberForm.value.lastName.trim()) {
    await notify('Le nom et le prénom sont obligatoires.', 'danger');
    return;
  }
  try {
    const savedId = editingMemberId.value;
    await store.saveMember(memberForm.value, savedId);
    memberEditorOpen.value = false;
    await charger();
    if (savedId) {
      const updated = members.value.find((member) => member.id === savedId);
      if (updated) await ouvrirFiche(updated);
    }
    await notify(savedId ? 'Fiche membre mise à jour.' : 'Membre ajouté au club.');
  } catch (error) {
    console.error('Échec de l’enregistrement du membre.', error);
    await notify(error instanceof Error ? error.message : 'Enregistrement du membre impossible.', 'danger');
  }
}

async function confirmerSuppressionMembre(): Promise<void> {
  if (!selectedMember.value) return;
  const member = selectedMember.value;
  const alert = await alertController.create({
    header: 'Supprimer ce membre ?',
    message: `La fiche, les notes et l’historique de ${member.firstName} ${member.lastName} seront supprimés.`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void supprimerMembre(member); } },
    ],
  });
  await alert.present();
}

async function supprimerMembre(member: Member): Promise<void> {
  try {
    await store.deleteMember(member.id);
    fermerFiche();
    await charger();
    await notify('Membre supprimé.');
  } catch (error) {
    console.error('Échec de la suppression du membre.', error);
    await notify('Suppression impossible. Réessayez.', 'danger');
  }
}

function ouvrirNouveauGrade(): void {
  editingGradeId.value = undefined;
  gradeForm.value = emptyGrade();
  gradeEditorOpen.value = true;
}

function ouvrirEditionGrade(grade: Grade): void {
  editingGradeId.value = grade.id;
  gradeForm.value = { name: grade.name, rank: grade.rank, beltColor: grade.beltColor, stripeColor: grade.stripeColor ?? '' };
  gradeEditorOpen.value = true;
}

async function enregistrerGrade(): Promise<void> {
  if (!gradeForm.value.name.trim() || !Number.isInteger(gradeForm.value.rank) || gradeForm.value.rank < 1) {
    await notify('Indiquez un nom et un rang entier supérieur à zéro.', 'danger');
    return;
  }
  if (grades.value.some((grade) => grade.rank === gradeForm.value.rank && grade.id !== editingGradeId.value)) {
    await notify('Un grade existe déjà avec ce rang.', 'danger');
    return;
  }
  try {
    await store.saveGrade({
      ...gradeForm.value,
      name: gradeForm.value.name.trim(),
      stripeColor: gradeForm.value.stripeColor || null,
    }, editingGradeId.value);
    gradeEditorOpen.value = false;
    await charger();
    await notify(editingGradeId.value ? 'Grade mis à jour.' : 'Grade ajouté.');
  } catch (error) {
    console.error('Échec de l’enregistrement du grade.', error);
    await notify('Enregistrement impossible : le rang est peut-être déjà utilisé.', 'danger');
  }
}

async function confirmerSuppressionGrade(grade: Grade): Promise<void> {
  const alert = await alertController.create({
    header: 'Supprimer ce grade ?',
    message: `${grade.name} ne peut pas être supprimé s’il est déjà utilisé dans un parcours.`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void supprimerGrade(grade); } },
    ],
  });
  await alert.present();
}

async function supprimerGrade(grade: Grade): Promise<void> {
  try {
    await store.deleteGrade(grade.id);
    await charger();
    await notify('Grade supprimé.');
  } catch (error) {
    console.error('Échec de la suppression du grade.', error);
    await notify('Ce grade est utilisé dans un historique et ne peut pas être supprimé.', 'danger');
  }
}

function preparerNouveauGradeMembre(): void {
  if (!selectedMember.value) return;
  historyEditId.value = null;
  historyForm.value = { gradeId: '', obtainedAt: new Date().toISOString().slice(0, 10) };
  historyFormVisible.value = true;
}

function editerGradeMembre(entry: GradeHistory): void {
  historyEditId.value = entry.id;
  historyFormVisible.value = false;
  historyForm.value = { gradeId: entry.gradeId, obtainedAt: entry.obtainedAt };
}

async function enregistrerGradeMembre(): Promise<void> {
  if (!selectedMember.value || !historyForm.value.gradeId || !historyForm.value.obtainedAt) {
    await notify('Choisissez un grade et sa date d’obtention.', 'danger');
    return;
  }
  try {
    await store.saveMemberGrade(selectedMember.value.id, historyForm.value.gradeId, historyForm.value.obtainedAt, historyEditId.value ?? undefined);
    historyFormVisible.value = false;
    historyEditId.value = null;
    await charger();
    await refreshMemberDetails(selectedMember.value.id);
    await notify('Parcours de grades mis à jour.');
  } catch (error) {
    console.error('Échec de l’enregistrement du parcours.', error);
    await notify('Ce grade figure déjà dans le parcours ou la date est invalide.', 'danger');
  }
}

async function supprimerGradeMembre(entry: GradeHistory): Promise<void> {
  try {
    await store.deleteMemberGrade(entry.id);
    if (!selectedMember.value) return;
    await charger();
    await refreshMemberDetails(selectedMember.value.id);
    await notify('Grade retiré du parcours.');
  } catch (error) {
    console.error('Échec de la suppression du grade du parcours.', error);
    await notify('Suppression de ce grade impossible.', 'danger');
  }
}

function editerNote(note: MemberNote): void {
  editingNoteId.value = note.id;
  noteDraft.value = note.content;
}

async function enregistrerNote(id?: string): Promise<void> {
  if (!selectedMember.value || !noteDraft.value.trim()) {
    await notify('Saisissez le texte de la note.', 'danger');
    return;
  }
  try {
    await store.saveNote(selectedMember.value.id, noteDraft.value, id);
    noteDraft.value = '';
    editingNoteId.value = null;
    await refreshMemberDetails(selectedMember.value.id);
    await notify(id ? 'Note mise à jour.' : 'Note ajoutée.');
  } catch (error) {
    console.error('Échec de l’enregistrement de la note.', error);
    await notify('Enregistrement de la note impossible.', 'danger');
  }
}

async function supprimerNote(note: MemberNote): Promise<void> {
  try {
    await store.deleteNote(note.id);
    if (selectedMember.value) await refreshMemberDetails(selectedMember.value.id);
    await notify('Note supprimée.');
  } catch (error) {
    console.error('Échec de la suppression de la note.', error);
    await notify('Suppression de la note impossible.', 'danger');
  }
}

function pdfRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function bytesToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function loadLogoDataUrl(): Promise<string> {
  const response = await fetch(`${import.meta.env.BASE_URL}images/club-faneva-logo.png`);
  if (!response.ok) throw new Error('Impossible de charger le logo du club pour la fiche PDF.');
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le logo du club.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

async function exporterFiche(): Promise<void> {
  if (!selectedMember.value) return;
  const member = selectedMember.value;
  const filename = `fiche-${member.lastName}-${member.firstName}`.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase();
  try {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const logo = await loadLogoDataUrl();
    let cursorY = 55;

    const drawHeader = (continued = false): void => {
      pdf.setFillColor(16, 27, 44);
      pdf.rect(0, 0, pageWidth, 45, 'F');
      pdf.addImage(logo, 'PNG', margin, 9, 24, 24);
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.text(continued ? 'CLUB FANEVA · TAEKWONDO ITF · SUITE' : 'CLUB FANEVA · TAEKWONDO ITF', margin + 30, 15);
      pdf.setFontSize(18);
      pdf.text(`${member.lastName} ${member.firstName}`, margin + 30, 25, { maxWidth: pageWidth - margin * 2 - 68 });
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(216, 224, 234);
      pdf.text(`FICHE DU PRATIQUANT · ÉDITÉE LE ${formatDate(new Date().toISOString().slice(0, 10)).toLocaleUpperCase('fr-FR')}`, margin + 30, 34);

      const photoType = member.photo.match(/^data:image\/(jpeg|png);base64,/i)?.[1];
      if (photoType) pdf.addImage(member.photo, photoType.toUpperCase(), pageWidth - margin - 28, 8, 28, 28);
    };

    const ensureSpace = (height: number): void => {
      if (cursorY + height <= pageHeight - 18) return;
      pdf.addPage();
      drawHeader(true);
      cursorY = 55;
    };

    const section = (title: string): void => {
      ensureSpace(13);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(25, 37, 54);
      pdf.text(title.toLocaleUpperCase('fr-FR'), margin, cursorY);
      pdf.setDrawColor(224, 228, 233);
      pdf.line(margin, cursorY + 2, pageWidth - margin, cursorY + 2);
      cursorY += 9;
    };

    const infoCard = (label: string, value: string, x: number, y: number, width: number, height = 18): void => {
      pdf.setFillColor(244, 246, 248);
      pdf.roundedRect(x, y, width, height, 2, 2, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7);
      pdf.setTextColor(112, 122, 136);
      pdf.text(label.toLocaleUpperCase('fr-FR'), x + 3, y + 5);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(25, 37, 54);
      pdf.text(pdf.splitTextToSize(value || '—', width - 6).slice(0, 2), x + 3, y + 11);
    };

    drawHeader();
    section('Informations du membre');
    const gap = 4;
    const halfWidth = (contentWidth - gap) / 2;
    infoCard('Date de naissance', formatDate(member.birthDate), margin, cursorY, halfWidth);
    infoCard('Téléphone', member.phone, margin + halfWidth + gap, cursorY, halfWidth);
    cursorY += 22;
    infoCard('Adresse', member.address, margin, cursorY, contentWidth, 20);
    cursorY += 24;
    infoCard('Nom du père', member.fatherName, margin, cursorY, halfWidth);
    infoCard('Nom de la mère', member.motherName, margin + halfWidth + gap, cursorY, halfWidth);
    cursorY += 23;

    section('Grade actuel');
    const current = currentGrade(member.id);
    pdf.setFillColor(244, 246, 248);
    pdf.roundedRect(margin, cursorY, contentWidth, 18, 2, 2, 'F');
    if (current) {
      pdf.setFillColor(...pdfRgb(current.beltColor));
      pdf.roundedRect(margin + 4, cursorY + 6, 18, 6, 1, 1, 'F');
      if (current.stripeColor) {
        pdf.setFillColor(...pdfRgb(current.stripeColor));
        pdf.rect(margin + 16, cursorY + 6, 2, 6, 'F');
      }
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(25, 37, 54);
    pdf.text(current?.gradeName ?? 'Aucun grade enregistré', margin + 27, cursorY + 11);
    cursorY += 25;

    section('Parcours de grades');
    if (memberHistory.value.length === 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(112, 122, 136);
      pdf.text('Aucun grade enregistré.', margin, cursorY + 2);
      cursorY += 10;
    } else {
      for (const entry of memberHistory.value) {
        ensureSpace(10);
        pdf.setFillColor(...pdfRgb(entry.beltColor));
        pdf.roundedRect(margin, cursorY - 3, 16, 5, 1, 1, 'F');
        if (entry.stripeColor) {
          pdf.setFillColor(...pdfRgb(entry.stripeColor));
          pdf.rect(margin + 11, cursorY - 3, 2, 5, 'F');
        }
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);
        pdf.setTextColor(25, 37, 54);
        pdf.text(entry.gradeName, margin + 22, cursorY + 1);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(112, 122, 136);
        pdf.text(formatDate(entry.obtainedAt), pageWidth - margin, cursorY + 1, { align: 'right' });
        pdf.setDrawColor(238, 240, 243);
        pdf.line(margin + 22, cursorY + 4, pageWidth - margin, cursorY + 4);
        cursorY += 9;
      }
    }

    section('Notes du club');
    if (memberNotes.value.length === 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(112, 122, 136);
      pdf.text('Aucune note.', margin, cursorY + 2);
    } else {
      for (const note of memberNotes.value) {
        const lines = pdf.splitTextToSize(note.content, contentWidth - 8);
        const blockHeight = lines.length * 4.5 + 11;
        ensureSpace(blockHeight);
        pdf.setFillColor(244, 246, 248);
        pdf.roundedRect(margin, cursorY - 3, contentWidth, blockHeight, 2, 2, 'F');
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        pdf.setTextColor(25, 37, 54);
        pdf.text(lines, margin + 4, cursorY + 2);
        pdf.setFontSize(7);
        pdf.setTextColor(112, 122, 136);
        pdf.text(formatDateTime(note.createdAt), margin + 4, cursorY + 2 + lines.length * 4.5);
        cursorY += blockHeight + 3;
      }
    }

    const pageCount = pdf.getNumberOfPages();
    for (let page = 1; page <= pageCount; page++) {
      pdf.setPage(page);
      pdf.setDrawColor(224, 228, 233);
      pdf.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7);
      pdf.setTextColor(112, 122, 136);
      pdf.text('CLUB FANEVA · TAEKWONDO ITF', margin, pageHeight - 8);
      pdf.text(`${page} / ${pageCount}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
    }

    if (Capacitor.getPlatform() === 'web') {
      pdf.save(`${filename}.pdf`);
    } else {
      const base64 = bytesToBase64(pdf.output('arraybuffer'));
      const { uri } = await Filesystem.writeFile({
        path: `${filename}.pdf`,
        data: base64,
        directory: Directory.Cache,
      });
      await Share.share({
        title: 'Fiche membre PDF',
        text: `${member.firstName} ${member.lastName} · Club Faneva Taekwondo ITF`,
        url: uri,
        dialogTitle: 'Exporter la fiche PDF',
      });
    }
    await notify('Fiche PDF exportée.');
  } catch (error) {
    console.error('Échec de l’export de la fiche.', error);
    await notify(error instanceof Error ? error.message : 'Export de la fiche impossible.', 'danger');
  }
}

onMounted(charger);
</script>
