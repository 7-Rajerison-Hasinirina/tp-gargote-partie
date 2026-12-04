<template>
  <section class="theory-page">
    <div class="theory-section-tabs" role="tablist" aria-label="Contenus théoriques">
      <button role="tab" :aria-selected="section === 'tuls'" :class="{ active: section === 'tuls' }" @click="section = 'tuls'">
        <ion-icon :icon="ribbonOutline" /><span>Tul</span>
      </button>
      <button role="tab" :aria-selected="section === 'notes'" :class="{ active: section === 'notes' }" @click="section = 'notes'">
        <ion-icon :icon="documentTextOutline" /><span>Notes</span>
      </button>
      <button role="tab" :aria-selected="section === 'guide'" :class="{ active: section === 'guide' }" @click="section = 'guide'">
        <ion-icon :icon="bookOutline" /><span>Guide PDF</span>
      </button>
    </div>

    <template v-if="section === 'tuls'">
      <div class="theory-heading">
        <div>
          <p class="eyebrow">Programme Chang-Hon</p>
          <h2>Les Tul</h2>
          <p class="theory-description">Du Chon-Ji au Choong-Moo · 9e au 1er Keup</p>
        </div>
        <ion-button aria-label="Ajouter un Tul" @click="ouvrirNouveauTul">
          <ion-icon slot="start" :icon="addOutline" /><span>Ajouter</span>
        </ion-button>
      </div>

      <div class="study-callout">
        <span class="callout-mark">10e</span>
        <div><strong>Avant le premier Tul : les exercices Saju</strong><p>Saju Jirugi (14 mouvements) et Saju Makgi (16 mouvements) travaillent les quatre directions. Ce sont des exercices fondamentaux, pas des Tul nommés.</p></div>
      </div>

      <div v-if="loading" class="empty-state">Chargement des fiches de théorie…</div>
      <div v-else-if="loadError" class="empty-state">
        <strong>Les fiches de théorie ne sont pas disponibles.</strong>
        <p>{{ loadError }}</p>
        <ion-button @click="charger">Réessayer</ion-button>
      </div>
      <div v-else-if="tuls.length" class="theory-list">
        <article v-for="tul in tuls" :key="tul.id" class="tul-card">
          <span class="tul-belt" :style="{ background: tul.beltColor }" />
          <button class="tul-card-main" @click="selectedTul = tul">
            <span class="tul-order">TUL {{ String(tul.tulNumber).padStart(2, '0') }}</span>
            <strong>{{ tul.name }}</strong>
            <small>{{ tul.grade }} · {{ tul.movementCount }} mouvements</small>
          </button>
          <div class="tul-actions">
            <ion-button fill="clear" aria-label="Modifier le Tul" @click="ouvrirEditionTul(tul)">
              <ion-icon slot="icon-only" :icon="createOutline" />
            </ion-button>
            <ion-button fill="clear" color="danger" aria-label="Supprimer le Tul" @click="confirmerSuppressionTul(tul)">
              <ion-icon slot="icon-only" :icon="trashOutline" />
            </ion-button>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">
        <strong>Aucun Tul enregistré.</strong>
        <span>Ajoutez le premier Tul du programme.</span>
      </div>
    </template>

    <template v-else-if="section === 'notes'">
      <div class="theory-heading">
        <div>
          <p class="eyebrow">Carnet personnel</p>
          <h2>Notes simples</h2>
          <p class="theory-description">Vos repères de révision, conservés sur cet appareil.</p>
        </div>
        <ion-button aria-label="Ajouter une note" @click="ouvrirNouvelleNote">
          <ion-icon slot="start" :icon="addOutline" /><span>Ajouter</span>
        </ion-button>
      </div>
      <ion-searchbar v-model="search" class="search-box" placeholder="Rechercher dans les notes" />
      <div v-if="filteredNotes.length" class="theory-list">
        <article v-for="note in filteredNotes" :key="note.id" class="simple-note-card">
          <div class="simple-note-copy">
            <strong>{{ note.title || 'Note sans titre' }}</strong>
            <p>{{ note.content }}</p>
            <small>Modifiée le {{ formatDate(note.updatedAt) }}</small>
          </div>
          <div class="tul-actions">
            <ion-button fill="clear" aria-label="Modifier la note" @click="ouvrirEditionNote(note)">
              <ion-icon slot="icon-only" :icon="createOutline" />
            </ion-button>
            <ion-button fill="clear" color="danger" aria-label="Supprimer la note" @click="confirmerSuppressionNote(note)">
              <ion-icon slot="icon-only" :icon="trashOutline" />
            </ion-button>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">
        <strong>{{ notes.length ? 'Aucune note trouvée.' : 'Votre carnet est vide.' }}</strong>
        <span>{{ notes.length ? 'Essayez un autre mot-clé.' : 'Ajoutez une note pour garder une idée en mémoire.' }}</span>
      </div>
    </template>

    <template v-else>
      <div class="theory-heading guide-heading">
        <div>
          <p class="eyebrow">Référence du club</p>
          <h2>Guide théorique ITF</h2>
          <p class="theory-description">13 pages · du 10e au 1er Keup</p>
        </div>
        <ion-icon class="guide-icon" :icon="bookOutline" />
      </div>

      <div class="guide-cover">
        <div class="guide-cover-top"><span>CLUB FANEVA</span><span>TAEKWONDO ITF</span></div>
        <div class="guide-cover-body">
          <p class="eyebrow">Guide de révision</p>
          <h3>Théorie<br />des grades couleur</h3>
          <p>Histoire · Signification · Mouvements · Techniques</p>
        </div>
        <div class="guide-cover-bottom">CHANG-HON · 10e KEUP → 1er KEUP</div>
      </div>

      <div class="guide-actions">
        <a v-if="isWeb" class="guide-open-button" :href="guideUrl" target="_blank" rel="noopener">
          <ion-icon :icon="bookOutline" /><span>Ouvrir le guide PDF</span>
        </a>
        <ion-button v-else expand="block" :disabled="sharingGuide" @click="partagerGuide">
          <ion-icon slot="start" :icon="downloadOutline" />
          {{ sharingGuide ? 'Préparation du guide…' : 'Partager le guide PDF' }}
        </ion-button>
      </div>

      <h3 class="theory-subheading">Progression des grades</h3>
      <div class="grade-progress-list">
        <div class="grade-progress-row">
          <span class="belt-swatch" :style="{ background: 'linear-gradient(90deg, #f4f4ef 0 70%, #f4c542 70% 82%, #f4f4ef 82%)' }" />
          <strong>10e Keup</strong><span>Saju Jirugi · Saju Makgi</span>
        </div>
        <div v-for="tul in tuls" :key="`progress-${tul.id}`" class="grade-progress-row">
          <span class="belt-swatch" :style="{ background: tul.beltColor }" />
          <strong>{{ tul.grade }}</strong><span>{{ tul.name }} · {{ tul.movementCount }} mouvements</span>
        </div>
      </div>
      <p class="guide-footnote">Les exigences peuvent varier selon les fédérations et les clubs. Le programme de l’instructeur reste prioritaire.</p>
    </template>

    <ion-modal :is-open="tulEditorOpen" @didDismiss="tulEditorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="tulEditorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingTulId ? 'Modifier le Tul' : 'Nouveau Tul' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="enregistrerTul">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="theory-form" @submit.prevent="enregistrerTul">
          <div class="field"><label for="tulName">Nom du Tul *</label><input id="tulName" v-model="tulForm.name" required placeholder="Ex. Chon-Ji" /></div>
          <div class="form-pair">
            <div class="field">
              <label for="tulGrade">Grade *</label>
              <select id="tulGrade" v-model="tulForm.grade" required @change="mettreAJourCouleurTul">
                <option v-for="grade in keupGrades" :key="grade.name" :value="grade.name">{{ grade.name }}</option>
              </select>
            </div>
            <div class="field"><label for="tulNumber">Ordre du Tul</label><input id="tulNumber" v-model.number="tulForm.tulNumber" type="number" min="1" required /></div>
          </div>
          <div class="form-pair">
            <div class="field"><label for="tulMovements">Nombre de mouvements</label><input id="tulMovements" v-model.number="tulForm.movementCount" type="number" min="1" required /></div>
            <div class="field"><label for="tulColor">Couleur de ceinture</label><input id="tulColor" v-model="tulForm.beltColor" type="color" /></div>
          </div>
          <div class="field"><label for="tulSummary">Contexte historique</label><textarea id="tulSummary" v-model="tulForm.summary" rows="3" /></div>
          <div class="field"><label for="tulMeaning">Signification</label><textarea id="tulMeaning" v-model="tulForm.meaning" rows="3" /></div>
          <div class="field"><label for="tulTechniques">Techniques à reconnaître</label><textarea id="tulTechniques" v-model="tulForm.techniques" rows="3" /></div>
          <div class="field"><label for="tulRemember">À retenir</label><textarea id="tulRemember" v-model="tulForm.remember" rows="2" /></div>
          <ion-button type="submit" expand="block">Enregistrer le Tul</ion-button>
        </form>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="Boolean(selectedTul)" @didDismiss="selectedTul = null">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="selectedTul = null">Fermer</ion-button></ion-buttons>
          <ion-title>{{ selectedTul?.name }}</ion-title>
          <ion-buttons slot="end">
            <ion-button aria-label="Modifier ce Tul" @click="selectedTul && ouvrirEditionTul(selectedTul)">
              <ion-icon slot="icon-only" :icon="createOutline" />
            </ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content v-if="selectedTul">
        <div class="tul-detail">
          <div class="tul-detail-banner" :style="{ '--tul-color': selectedTul.beltColor }">
            <span>TUL {{ String(selectedTul.tulNumber).padStart(2, '0') }} · {{ selectedTul.grade }}</span>
            <strong>{{ selectedTul.name }}</strong>
            <small>{{ selectedTul.movementCount }} mouvements</small>
          </div>
          <section><h3>Contexte historique</h3><p>{{ selectedTul.summary || 'Non renseigné.' }}</p></section>
          <section><h3>Signification</h3><p>{{ selectedTul.meaning || 'Non renseignée.' }}</p></section>
          <section><h3>Techniques à reconnaître</h3><p>{{ selectedTul.techniques || 'Non renseignées.' }}</p></section>
          <section class="remember-box"><h3>À retenir</h3><p>{{ selectedTul.remember || 'Non renseigné.' }}</p></section>
        </div>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="noteEditorOpen" @didDismiss="noteEditorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="noteEditorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingNoteId ? 'Modifier la note' : 'Nouvelle note' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="enregistrerNote">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="theory-form" @submit.prevent="enregistrerNote">
          <div class="field"><label for="noteTitle">Titre (facultatif)</label><input id="noteTitle" v-model="noteForm.title" placeholder="Ex. Révision du Chon-Ji" /></div>
          <div class="field"><label for="noteContent">Ma note *</label><textarea id="noteContent" v-model="noteForm.content" rows="7" required placeholder="Écrivez un repère de révision…" /></div>
          <ion-button type="submit" expand="block">Enregistrer la note</ion-button>
        </form>
      </ion-content>
    </ion-modal>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonSearchbar,
  IonTitle, IonToolbar, alertController, toastController,
} from '@ionic/vue';
import {
  addOutline, bookOutline, createOutline, documentTextOutline, downloadOutline,
  ribbonOutline, trashOutline,
} from 'ionicons/icons';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import * as store from '../database';
import type { TheoryNote, Tul, TulInput } from '../types';

const guidePath = 'documents/guide-theorique-taekwondo-itf-10e-au-1er-keup.pdf';
const guideUrl = `${import.meta.env.BASE_URL}${guidePath}`;
const isWeb = Capacitor.getPlatform() === 'web';
const keupGrades = [
  { name: '9e Keup', rank: 2, color: '#f4f4ef' },
  { name: '8e Keup', rank: 3, color: '#f4c542' },
  { name: '7e Keup', rank: 4, color: '#f4c542' },
  { name: '6e Keup', rank: 5, color: '#31956a' },
  { name: '5e Keup', rank: 6, color: '#31956a' },
  { name: '4e Keup', rank: 7, color: '#3284cc' },
  { name: '3e Keup', rank: 8, color: '#3284cc' },
  { name: '2e Keup', rank: 9, color: '#dc514b' },
  { name: '1er Keup', rank: 10, color: '#dc514b' },
] as const;

const section = ref<'tuls' | 'notes' | 'guide'>('tuls');
const loading = ref(true);
const loadError = ref('');
const tuls = ref<Tul[]>([]);
const notes = ref<TheoryNote[]>([]);
const search = ref('');
const selectedTul = ref<Tul | null>(null);
const tulEditorOpen = ref(false);
const noteEditorOpen = ref(false);
const editingTulId = ref<string | undefined>();
const editingNoteId = ref<string | undefined>();
const sharingGuide = ref(false);
const tulForm = ref<TulInput>(emptyTul());
const noteForm = ref({ title: '', content: '' });

const filteredNotes = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('fr');
  if (!term) return notes.value;
  return notes.value.filter((note) => `${note.title} ${note.content}`.toLocaleLowerCase('fr').includes(term));
});

function emptyTul(): TulInput {
  return {
    name: '',
    grade: '9e Keup',
    gradeRank: 2,
    tulNumber: tuls.value.length + 1,
    movementCount: 1,
    beltColor: '#f4f4ef',
    summary: '',
    meaning: '',
    techniques: '',
    remember: '',
  };
}

function mettreAJourCouleurTul(): void {
  const grade = keupGrades.find((item) => item.name === tulForm.value.grade);
  if (!grade) return;
  tulForm.value.gradeRank = grade.rank;
  tulForm.value.beltColor = grade.color;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value));
}

async function notifier(message: string, color: 'success' | 'danger' = 'success'): Promise<void> {
  const toast = await toastController.create({ message, duration: 2200, position: 'top', color });
  await toast.present();
}

async function charger(): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    [tuls.value, notes.value] = await Promise.all([store.listTuls(), store.listTheoryNotes()]);
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Erreur inconnue.';
    console.error('Échec du chargement des contenus théoriques.', error);
  } finally {
    loading.value = false;
  }
}

function ouvrirNouveauTul(): void {
  editingTulId.value = undefined;
  tulForm.value = emptyTul();
  tulEditorOpen.value = true;
}

function ouvrirEditionTul(tul: Tul): void {
  editingTulId.value = tul.id;
  selectedTul.value = null;
  tulForm.value = {
    name: tul.name,
    grade: tul.grade,
    gradeRank: tul.gradeRank,
    tulNumber: tul.tulNumber,
    movementCount: tul.movementCount,
    beltColor: tul.beltColor,
    summary: tul.summary,
    meaning: tul.meaning,
    techniques: tul.techniques,
    remember: tul.remember,
  };
  tulEditorOpen.value = true;
}

async function enregistrerTul(): Promise<void> {
  if (!tulForm.value.name.trim() || !tulForm.value.grade.trim()
    || !Number.isInteger(tulForm.value.tulNumber) || tulForm.value.tulNumber < 1
    || !Number.isInteger(tulForm.value.movementCount) || tulForm.value.movementCount < 1) {
    await notifier('Vérifiez le nom, le grade, l’ordre et le nombre de mouvements.', 'danger');
    return;
  }
  try {
    await store.saveTul(tulForm.value, editingTulId.value);
    tulEditorOpen.value = false;
    await charger();
    await notifier(editingTulId.value ? 'Tul mis à jour.' : 'Tul ajouté.');
  } catch (error) {
    console.error('Échec de l’enregistrement du Tul.', error);
    await notifier('Enregistrement du Tul impossible.', 'danger');
  }
}

async function confirmerSuppressionTul(tul: Tul): Promise<void> {
  const alert = await alertController.create({
    header: `Supprimer ${tul.name} ?`,
    message: 'Cette fiche de théorie sera supprimée de cet appareil.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void supprimerTul(tul); } },
    ],
  });
  await alert.present();
}

async function supprimerTul(tul: Tul): Promise<void> {
  try {
    await store.deleteTul(tul.id);
    if (selectedTul.value?.id === tul.id) selectedTul.value = null;
    await charger();
    await notifier('Tul supprimé.');
  } catch (error) {
    console.error('Échec de la suppression du Tul.', error);
    await notifier('Suppression du Tul impossible.', 'danger');
  }
}

function ouvrirNouvelleNote(): void {
  editingNoteId.value = undefined;
  noteForm.value = { title: '', content: '' };
  noteEditorOpen.value = true;
}

function ouvrirEditionNote(note: TheoryNote): void {
  editingNoteId.value = note.id;
  noteForm.value = { title: note.title, content: note.content };
  noteEditorOpen.value = true;
}

async function enregistrerNote(): Promise<void> {
  if (!noteForm.value.content.trim()) {
    await notifier('La note ne peut pas être vide.', 'danger');
    return;
  }
  try {
    await store.saveTheoryNote(noteForm.value.title, noteForm.value.content, editingNoteId.value);
    noteEditorOpen.value = false;
    await charger();
    await notifier(editingNoteId.value ? 'Note mise à jour.' : 'Note ajoutée.');
  } catch (error) {
    console.error('Échec de l’enregistrement de la note théorique.', error);
    await notifier('Enregistrement de la note impossible.', 'danger');
  }
}

async function confirmerSuppressionNote(note: TheoryNote): Promise<void> {
  const alert = await alertController.create({
    header: 'Supprimer cette note ?',
    message: note.title || 'Cette note sera supprimée de cet appareil.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void supprimerNote(note); } },
    ],
  });
  await alert.present();
}

async function supprimerNote(note: TheoryNote): Promise<void> {
  try {
    await store.deleteTheoryNote(note.id);
    await charger();
    await notifier('Note supprimée.');
  } catch (error) {
    console.error('Échec de la suppression de la note théorique.', error);
    await notifier('Suppression de la note impossible.', 'danger');
  }
}

function bytesToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function partagerGuide(): Promise<void> {
  if (isWeb) return;
  sharingGuide.value = true;
  try {
    const response = await fetch(guideUrl);
    if (!response.ok) throw new Error('Le guide PDF est introuvable dans les fichiers de l’application.');
    const base64 = bytesToBase64(await response.arrayBuffer());
    const { uri } = await Filesystem.writeFile({
      path: 'guide-theorique-taekwondo-itf-10e-au-1er-keup.pdf',
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: 'Guide théorique Taekwondo ITF',
      text: 'Guide théorique des grades couleur — Club Faneva',
      url: uri,
      dialogTitle: 'Ouvrir ou partager le guide PDF',
    });
  } catch (error) {
    console.error('Échec de l’ouverture ou du partage du guide.', error);
    await notifier(error instanceof Error ? error.message : 'Impossible d’ouvrir le guide.', 'danger');
  } finally {
    sharingGuide.value = false;
  }
}

onMounted(charger);
</script>
