<template>
  <ion-page>
    <ion-header class="app-header">
      <ion-toolbar>
        <div slot="start" class="brand-mark"><img src="/laoka-icon.svg" alt="" /></div>
        <div class="brand-copy">
          <strong>laoka<span>.</span></strong>
          <small>SAKAFO ISAN’ANDRO</small>
        </div>
        <ion-button slot="end" fill="clear" class="header-add" aria-label="Ajouter un laoka" @click="openNewMeal">
          <ion-icon slot="icon-only" :icon="addOutline" />
        </ion-button>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <main class="page-shell">
        <section class="welcome-card">
          <div class="welcome-copy">
            <p class="eyebrow">Miaraka amin’ny fitiavana</p>
            <h1>Ny sakafo tsara<br />manomboka eto.</h1>
            <p>Organisez les plats de la semaine, gardez vos recettes préférées.</p>
          </div>
          <img src="/images/romazava.svg" alt="Illustration d’un plat de romazava" />
          <span class="welcome-stamp"><ion-icon :icon="sparklesOutline" /> Fait maison</span>
        </section>

        <div class="view-switch" role="tablist" aria-label="Affichage des laoka">
          <button :class="{ active: activeView === 'week' }" role="tab" :aria-selected="activeView === 'week'" @click="activeView = 'week'">
            <ion-icon :icon="calendarOutline" /> Ma semaine
          </button>
          <button :class="{ active: activeView === 'favorites' }" role="tab" :aria-selected="activeView === 'favorites'" @click="activeView = 'favorites'">
            <ion-icon :icon="heartOutline" /> Mes favoris
            <span v-if="favorites.length" class="favorite-count">{{ favorites.length }}</span>
          </button>
        </div>

        <div v-if="loading" class="empty-state"><ion-spinner name="crescent" /><span>Préparation de votre agenda…</span></div>
        <div v-else-if="loadError" class="empty-state error-state">
          <strong>Vos laoka ne sont pas disponibles.</strong>
          <span>{{ loadError }}</span>
          <ion-button @click="loadData">Réessayer</ion-button>
        </div>

        <template v-else-if="activeView === 'week'">
          <section class="week-summary">
            <div class="summary-copy">
              <span class="summary-label"><ion-icon :icon="sparklesOutline" /> VOTRE AGENDA</span>
              <strong>{{ meals.length }} <small>{{ meals.length === 1 ? 'plat planifié' : 'plats planifiés' }}</small></strong>
            </div>
            <div class="summary-total"><span>Total semaine</span><strong>{{ formatPrice(weekTotal) }}</strong></div>
          </section>

          <section class="week-section" aria-label="Agenda hebdomadaire">
            <div class="week-heading">
              <button class="week-arrow" aria-label="Semaine précédente" @click="changeWeek(-7)"><ion-icon :icon="chevronBackOutline" /></button>
              <div><p class="eyebrow">VOTRE MENU</p><h2>{{ weekLabel }}</h2></div>
              <button class="week-arrow" aria-label="Semaine suivante" @click="changeWeek(7)"><ion-icon :icon="chevronForwardOutline" /></button>
            </div>

            <div class="days-strip" aria-label="Choisir un jour">
              <button
                v-for="day in weekDays"
                :key="day.date"
                class="day-button"
                :class="{ selected: selectedDate === day.date, 'has-meal': meals.some((meal) => meal.date === day.date) }"
                :aria-label="day.fullLabel"
                :aria-pressed="selectedDate === day.date"
                @click="selectedDate = day.date"
              >
                <span>{{ day.shortName }}</span>
                <strong>{{ day.number }}</strong>
                <i v-if="meals.some((meal) => meal.date === day.date)" />
              </button>
            </div>
            <div class="copy-week-control">
              <span>Reprendre le menu de la semaine dernière</span>
              <ion-button fill="outline" size="small" :disabled="copyingWeek" @click="copyPreviousWeek">
                <ion-icon slot="start" :icon="copyOutline" /> No change
              </ion-button>
            </div>
          </section>

          <section class="day-section">
            <div class="section-title">
              <div>
                <p class="eyebrow">AU MENU</p>
                <h2>{{ selectedDayLabel }}</h2>
              </div>
              <ion-button class="add-meal-button" @click="openNewMeal">
                <ion-icon slot="start" :icon="addOutline" /> Ajouter
              </ion-button>
            </div>

            <div v-if="dayMeals.length" class="meal-list">
              <article v-for="meal in dayMeals" :key="meal.id" class="meal-card">
                <button class="meal-art" :aria-label="`Voir ${meal.name}`" @click="openDetails(meal)">
                  <img :src="mealImage(meal)" :alt="`Illustration de ${meal.name}`" />
                  <span class="meal-day-badge">{{ formatDayAndMonth(meal.date) }}</span>
                </button>
                <div class="meal-card-body">
                  <div class="meal-copy" role="button" tabindex="0" @click="openDetails(meal)" @keydown.enter="openDetails(meal)">
                    <span class="meal-kicker"><ion-icon :icon="restaurantOutline" /> LAOKA DU JOUR</span>
                    <h3>{{ meal.name }}</h3>
                    <p>{{ meal.ingredients.length }} {{ meal.ingredients.length === 1 ? 'ingrédient' : 'ingrédients' }} <span>·</span> {{ formatPrice(meal.total) }}</p>
                  </div>
                  <button class="favorite-button" :class="{ favorited: meal.favorite }" :aria-label="meal.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'" @click="toggleFavorite(meal)">
                    <ion-icon :icon="meal.favorite ? heart : heartOutline" />
                  </button>
                </div>
                <div class="card-actions">
                  <span class="card-total">{{ formatPrice(meal.total) }}</span>
                  <div>
                    <ion-button fill="clear" aria-label="Modifier le laoka" @click="openEditMeal(meal)"><ion-icon slot="icon-only" :icon="createOutline" /></ion-button>
                    <ion-button fill="clear" color="danger" aria-label="Supprimer le laoka" @click="confirmDelete(meal)"><ion-icon slot="icon-only" :icon="trashOutline" /></ion-button>
                  </div>
                </div>
              </article>
            </div>
            <div v-else class="empty-state day-empty">
              <span class="empty-plate"><ion-icon :icon="restaurantOutline" /></span>
              <strong>Rien au menu pour l’instant.</strong>
              <span>Ajoutez un plat pour organiser cette journée.</span>
              <ion-button @click="openNewMeal"><ion-icon slot="start" :icon="addOutline" /> Ajouter un laoka</ion-button>
            </div>
          </section>
        </template>

        <section v-else class="favorites-section">
          <div class="section-title">
            <div><p class="eyebrow">VOS RECETTES AIMÉES</p><h2>Mes favoris <span class="gold-heart">♥</span></h2></div>
          </div>
          <div class="favorite-filters">
            <ion-searchbar v-model="favoriteSearch" placeholder="Rechercher un plat ou ingrédient" :debounce="150" />
            <label class="favorite-date-filter">
              <span>Filtrer par jour</span>
              <input v-model="favoriteDate" type="date" aria-label="Filtrer les favoris par jour" />
            </label>
          </div>
          <div v-if="filteredFavorites.length" class="meal-list">
            <article v-for="meal in filteredFavorites" :key="meal.id" class="meal-card">
              <button class="meal-art" :aria-label="`Voir ${meal.name}`" @click="openDetails(meal)">
                <img :src="mealImage(meal)" :alt="`Illustration de ${meal.name}`" />
                <span class="meal-day-badge">{{ formatLongDate(meal.date) }}</span>
              </button>
              <div class="meal-card-body">
                <div class="meal-copy" role="button" tabindex="0" @click="openDetails(meal)" @keydown.enter="openDetails(meal)">
                  <span class="meal-kicker"><ion-icon :icon="heart" /> RECETTE FAVORITE</span>
                  <h3>{{ meal.name }}</h3>
                  <p>{{ meal.ingredients.length }} {{ meal.ingredients.length === 1 ? 'ingrédient' : 'ingrédients' }} <span>·</span> {{ formatPrice(meal.total) }}</p>
                </div>
                <button class="favorite-button favorited" aria-label="Retirer des favoris" @click="toggleFavorite(meal)"><ion-icon :icon="heart" /></button>
              </div>
              <div class="card-actions">
                <span class="card-total">{{ formatPrice(meal.total) }}</span>
                <div>
                  <ion-button fill="clear" :aria-label="`Choisir une date pour ${meal.name}`" @click="openSchedule(meal)"><ion-icon slot="icon-only" :icon="calendarOutline" /></ion-button>
                  <ion-button fill="clear" aria-label="Modifier le laoka" @click="openEditMeal(meal)"><ion-icon slot="icon-only" :icon="createOutline" /></ion-button>
                  <ion-button fill="clear" color="danger" aria-label="Supprimer le laoka" @click="confirmDelete(meal)"><ion-icon slot="icon-only" :icon="trashOutline" /></ion-button>
                </div>
              </div>
            </article>
          </div>
          <div v-else-if="favorites.length" class="empty-state day-empty">
            <span class="empty-plate favorite-plate"><ion-icon :icon="searchOutline" /></span>
            <strong>Aucun favori ne correspond.</strong>
            <span>Essayez un autre nom, ingrédient ou jour.</span>
            <ion-button fill="outline" @click="clearFavoriteFilters">Effacer les filtres</ion-button>
          </div>
          <div v-else class="empty-state day-empty">
            <span class="empty-plate favorite-plate"><ion-icon :icon="heartOutline" /></span>
            <strong>Vos recettes préférées seront ici.</strong>
            <span>Appuyez sur le cœur d’un laoka pour le retrouver facilement.</span>
            <ion-button fill="outline" @click="activeView = 'week'">Voir ma semaine</ion-button>
          </div>
        </section>
      </main>
    </ion-content>

    <nav class="bottom-tabs" aria-label="Navigation principale">
      <button :class="{ active: activeView === 'week' }" @click="activeView = 'week'"><ion-icon :icon="calendarOutline" /><span>Ma semaine</span></button>
      <button :class="{ active: activeView === 'favorites' }" @click="activeView = 'favorites'"><ion-icon :icon="heartOutline" /><span>Favoris</span></button>
    </nav>

    <ion-modal :is-open="Boolean(selectedMeal)" @didDismiss="selectedMeal = null">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="selectedMeal = null">Fermer</ion-button></ion-buttons>
          <ion-title>Détail du laoka</ion-title>
          <ion-buttons slot="end"><ion-button aria-label="Ajouter aux favoris" @click="selectedMeal && toggleFavorite(selectedMeal)"><ion-icon slot="icon-only" :icon="selectedMeal?.favorite ? heart : heartOutline" /></ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content v-if="selectedMeal">
        <div class="detail-body">
          <img class="detail-image" :src="mealImage(selectedMeal)" :alt="`Illustration de ${selectedMeal.name}`" />
          <p class="eyebrow">{{ formatLongDate(selectedMeal.date) }}</p>
          <h2>{{ selectedMeal.name }}</h2>
          <div class="detail-label"><span>INGRÉDIENTS</span><span>PRIX</span></div>
          <div v-for="ingredient in selectedMeal.ingredients" :key="ingredient.id" class="ingredient-detail">
            <span><i />{{ ingredient.name }}</span><strong>{{ formatPrice(ingredient.price) }}</strong>
          </div>
          <div class="detail-total"><span>Total</span><strong>{{ formatPrice(selectedMeal.total) }}</strong></div>
          <ion-button expand="block" @click="openEditMeal(selectedMeal)"><ion-icon slot="start" :icon="createOutline" /> Modifier ce laoka</ion-button>
        </div>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="Boolean(schedulingMeal)" @didDismiss="schedulingMeal = null">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="schedulingMeal = null">Annuler</ion-button></ion-buttons>
          <ion-title>Choisir une date</ion-title>
          <ion-buttons slot="end"><ion-button strong :disabled="!scheduledDate" @click="scheduleFavorite">Valider</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <div v-if="schedulingMeal" class="schedule-body">
          <p class="eyebrow">REPROGRAMMER CE LAOKA</p>
          <h2>{{ schedulingMeal.name }}</h2>
          <p>Choisissez le jour précis où vous souhaitez le préparer.</p>
          <ion-datetime v-model="scheduledDate" presentation="date" :show-default-buttons="false" />
          <strong class="schedule-selected-date">{{ scheduledDate ? formatLongDate(scheduledDate) : 'Choisissez un jour' }}</strong>
        </div>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="editorOpen" @didDismiss="editorOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-button @click="editorOpen = false">Annuler</ion-button></ion-buttons>
          <ion-title>{{ editingId ? 'Modifier le laoka' : 'Nouveau laoka' }}</ion-title>
          <ion-buttons slot="end"><ion-button strong @click="saveMeal">Enregistrer</ion-button></ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <form class="editor-form" @submit.prevent="saveMeal">
          <div class="editor-intro">
            <span class="editor-icon"><ion-icon :icon="restaurantOutline" /></span>
            <div><strong>Un bon repas commence ici.</strong><span>Notez le plat et ce qu’il vous faut.</span></div>
          </div>
          <div class="field"><label for="mealName">Nom du laoka *</label><input id="mealName" v-model="form.name" required maxlength="100" placeholder="Ex. Tsaramaso sy totokena" /></div>
          <div class="field"><label for="mealDate">Jour *</label><input id="mealDate" v-model="form.date" type="date" required /></div>
          <div class="ingredients-heading"><div><strong>Ingrédients & prix</strong><small>Les prix sont en ariary.</small></div><ion-button size="small" fill="clear" @click="addIngredient"><ion-icon slot="start" :icon="addOutline" /> Ajouter</ion-button></div>
          <div v-for="(ingredient, index) in form.ingredients" :key="index" class="ingredient-fields">
            <div class="field"><label :for="`ingredient-${index}`">Ingrédient {{ index + 1 }}</label><input :id="`ingredient-${index}`" v-model="ingredient.name" maxlength="80" placeholder="Ex. Tsaramaso 2 kapoaka" /></div>
            <div class="field price-field"><label :for="`price-${index}`">Prix (Ar)</label><input :id="`price-${index}`" v-model.number="ingredient.price" type="number" min="0" step="1" inputmode="numeric" placeholder="3000" /><button v-if="form.ingredients.length > 1" type="button" class="remove-ingredient" :aria-label="`Supprimer ingrédient ${index + 1}`" @click="removeIngredient(index)"><ion-icon :icon="trashOutline" /></button></div>
          </div>
          <div class="form-total"><span>Total estimé</span><strong>{{ formatPrice(formTotal) }}</strong></div>
          <ion-button type="submit" expand="block">{{ editingId ? 'Enregistrer les modifications' : 'Ajouter à mon agenda' }}</ion-button>
        </form>
      </ion-content>
    </ion-modal>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  IonButton, IonButtons, IonContent, IonDatetime, IonHeader, IonIcon, IonModal, IonPage, IonSearchbar,
  IonSpinner, IonTitle, IonToolbar, alertController, toastController,
} from '@ionic/vue';
import {
  addOutline, calendarOutline, chevronBackOutline, chevronForwardOutline, copyOutline, createOutline,
  heart, heartOutline, restaurantOutline, searchOutline, sparklesOutline, trashOutline,
} from 'ionicons/icons';
import * as store from '../database';
import type { Laoka, LaokaInput } from '../types';

type ViewMode = 'week' | 'favorites';

interface IonBackButtonEvent extends CustomEvent {
  detail: {
    register(priority: number, handler: (processNextHandler: () => void) => void): void;
  };
}

const activeView = ref<ViewMode>('week');
const meals = ref<Laoka[]>([]);
const favorites = ref<Laoka[]>([]);
const loading = ref(true);
const loadError = ref('');
const today = localDateString(new Date());
const weekStart = ref(mondayOf(today));
const selectedDate = ref(today);
const selectedMeal = ref<Laoka | null>(null);
const schedulingMeal = ref<Laoka | null>(null);
const scheduledDate = ref('');
const editorOpen = ref(false);
const copyingWeek = ref(false);
const editingId = ref<string | undefined>();
const form = ref<LaokaInput>(emptyMeal());
const favoriteSearch = ref('');
const favoriteDate = ref('');
let nativeBackButtonListener: PluginListenerHandle | undefined;

const weekDays = computed(() => Array.from({ length: 7 }, (_, index) => {
  const date = addDays(weekStart.value, index);
  return {
    date,
    number: String(dateAtNoon(date).getDate()),
    shortName: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(dateAtNoon(date)).replace('.', ''),
    fullLabel: formatLongDate(date),
  };
}));
const weekEnd = computed(() => addDays(weekStart.value, 6));
const weekLabel = computed(() => {
  const start = dateAtNoon(weekStart.value);
  const end = dateAtNoon(weekEnd.value);
  const sameMonth = start.getMonth() === end.getMonth();
  const month = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(end);
  return sameMonth
    ? `${start.getDate()} – ${end.getDate()} ${month} ${end.getFullYear()}`
    : `${start.getDate()} ${new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(start)} – ${end.getDate()} ${month} ${end.getFullYear()}`;
});
const selectedDayLabel = computed(() => new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long', day: 'numeric', month: 'long',
}).format(dateAtNoon(selectedDate.value)));
const dayMeals = computed(() => meals.value.filter((meal) => meal.date === selectedDate.value));
const filteredFavorites = computed(() => {
  const term = normalizeSearch(favoriteSearch.value.trim());
  return favorites.value.filter((meal) => {
    if (favoriteDate.value && meal.date !== favoriteDate.value) return false;
    if (!term) return true;
    return [meal.name, ...meal.ingredients.map((ingredient) => ingredient.name), meal.date, formatLongDate(meal.date)]
      .some((value) => normalizeSearch(value).includes(term));
  });
});
const weekTotal = computed(() => meals.value.reduce((sum, meal) => sum + meal.total, 0));
const formTotal = computed(() => form.value.ingredients.reduce((sum, ingredient) => (
  sum + (Number.isSafeInteger(Number(ingredient.price)) && Number(ingredient.price) > 0 ? Number(ingredient.price) : 0)
), 0));

function localDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateAtNoon(date: string): Date {
  return new Date(`${date}T12:00:00`);
}

function addDays(date: string, days: number): string {
  const value = dateAtNoon(date);
  value.setDate(value.getDate() + days);
  return localDateString(value);
}

function formatLongDate(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(dateAtNoon(date));
}

function formatDayAndMonth(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(dateAtNoon(date)).replace('.', '');
}

function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} Ar`;
}

function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr-FR');
}

function clearFavoriteFilters(): void {
  favoriteSearch.value = '';
  favoriteDate.value = '';
}

function mealImage(meal: Laoka): string {
  return /tsaramaso|haricot|beans/i.test(meal.name) ? '/images/tsaramaso.svg' : '/images/romazava.svg';
}

function emptyMeal(): LaokaInput {
  return { name: '', date: selectedDate.value, ingredients: [{ name: '', price: 0 }] };
}

async function loadData(): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    await store.initializeDatabase();
    [meals.value, favorites.value] = await Promise.all([
      store.listMeals(weekStart.value, weekEnd.value),
      store.listFavorites(),
    ]);
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Une erreur inconnue est survenue.';
    console.error('Échec du chargement des laoka.', error);
  } finally {
    loading.value = false;
  }
}

function changeWeek(days: number): void {
  weekStart.value = addDays(weekStart.value, days);
  selectedDate.value = weekStart.value;
  void loadData();
}

function openNewMeal(): void {
  editingId.value = undefined;
  form.value = emptyMeal();
  editorOpen.value = true;
}

function openEditMeal(meal: Laoka): void {
  selectedMeal.value = null;
  editingId.value = meal.id;
  form.value = {
    name: meal.name,
    date: meal.date,
    ingredients: meal.ingredients.map(({ name, price }) => ({ name, price })),
  };
  editorOpen.value = true;
}

function openDetails(meal: Laoka): void {
  selectedMeal.value = meal;
}

function openSchedule(meal: Laoka): void {
  schedulingMeal.value = meal;
  scheduledDate.value = meal.date;
}

async function scheduleFavorite(): Promise<void> {
  const meal = schedulingMeal.value;
  if (!meal || !scheduledDate.value) return;
  try {
    await store.setMealDate(meal.id, scheduledDate.value);
    schedulingMeal.value = null;
    await loadData();
    await notify(`${meal.name} planifié pour le ${formatLongDate(scheduledDate.value)}.`);
  } catch (error) {
    console.error('Échec de la programmation du laoka favori.', error);
    await notify('Impossible de modifier la date de ce laoka.', 'danger');
  }
}

function addIngredient(): void {
  form.value.ingredients.push({ name: '', price: 0 });
}

function removeIngredient(index: number): void {
  form.value.ingredients.splice(index, 1);
}

async function notify(message: string, color: 'success' | 'danger' = 'success'): Promise<void> {
  const toast = await toastController.create({ message, duration: 2200, position: 'top', color });
  await toast.present();
}

async function saveMeal(): Promise<void> {
  const ingredients = form.value.ingredients.map((item) => ({
    name: item.name.trim(),
    price: Number(item.price),
  }));
  if (!form.value.name.trim() || !form.value.date || !ingredients.length || ingredients.some((item) => (
    !item.name || !Number.isSafeInteger(item.price) || item.price < 0
  ))) {
    await notify('Renseignez le nom, le jour et chaque ingrédient avec un prix valide.', 'danger');
    return;
  }
  try {
    await store.saveMeal({ ...form.value, name: form.value.name.trim(), ingredients }, editingId.value);
    selectedDate.value = form.value.date;
    weekStart.value = mondayOf(form.value.date);
    editorOpen.value = false;
    await loadData();
    await notify(editingId.value ? 'Laoka mis à jour.' : 'Laoka ajouté à votre agenda.');
  } catch (error) {
    console.error('Échec de l’enregistrement du laoka.', error);
    await notify('Enregistrement impossible. Réessayez.', 'danger');
  }
}

function mondayOf(date: string): string {
  const value = dateAtNoon(date);
  const offset = value.getDay() === 0 ? -6 : 1 - value.getDay();
  value.setDate(value.getDate() + offset);
  return localDateString(value);
}

async function toggleFavorite(meal: Laoka): Promise<void> {
  try {
    await store.setFavorite(meal.id, !meal.favorite);
    if (selectedMeal.value?.id === meal.id) {
      selectedMeal.value = { ...selectedMeal.value, favorite: !meal.favorite };
    }
    await loadData();
    await notify(meal.favorite ? 'Retiré de vos favoris.' : 'Ajouté à vos favoris.');
  } catch (error) {
    console.error('Échec de la mise à jour du favori.', error);
    await notify('Modification du favori impossible.', 'danger');
  }
}

async function confirmDelete(meal: Laoka): Promise<void> {
  const alert = await alertController.create({
    header: `Supprimer « ${meal.name} » ?`,
    message: 'Ce laoka et ses ingrédients seront supprimés de votre agenda.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => { void deleteMeal(meal); } },
    ],
  });
  await alert.present();
}

async function deleteMeal(meal: Laoka): Promise<void> {
  try {
    await store.deleteMeal(meal.id);
    selectedMeal.value = null;
    await loadData();
    await notify('Laoka supprimé.');
  } catch (error) {
    console.error('Échec de la suppression du laoka.', error);
    await notify('Suppression impossible. Réessayez.', 'danger');
  }
}

async function applyPreviousWeekCopy(replaceTarget: boolean): Promise<void> {
  if (copyingWeek.value) return;
  copyingWeek.value = true;
  try {
    const copiedCount = await store.copyPreviousWeek(weekStart.value, replaceTarget);
    if (!copiedCount) {
      await notify('La semaine dernière ne contient aucun laoka.', 'danger');
      return;
    }
    await loadData();
    await notify(`${copiedCount} laoka repris de la semaine dernière.`);
  } catch (error) {
    console.error('Échec de la copie du menu hebdomadaire.', error);
    await notify('Copie du menu impossible. Réessayez.', 'danger');
  } finally {
    copyingWeek.value = false;
  }
}

async function copyPreviousWeek(): Promise<void> {
  const previousStart = addDays(weekStart.value, -7);
  const previousEnd = addDays(previousStart, 6);
  let sourceCount: number;
  try {
    sourceCount = (await store.listMeals(previousStart, previousEnd)).length;
  } catch (error) {
    console.error('Échec du chargement du menu de la semaine dernière.', error);
    await notify('Menu de la semaine dernière indisponible.', 'danger');
    return;
  }
  if (!sourceCount) {
    await notify('La semaine dernière ne contient aucun laoka.', 'danger');
    return;
  }

  if (!meals.value.length) {
    await applyPreviousWeekCopy(false);
    return;
  }

  const alert = await alertController.create({
    header: 'Remplacer le menu de cette semaine ?',
    message: `Les ${meals.value.length} plats déjà planifiés et leurs ingrédients seront remplacés par les ${sourceCount} plats de la semaine dernière.`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Remplacer', role: 'destructive', handler: () => { void applyPreviousWeekCopy(true); } },
    ],
  });
  await alert.present();
}

function handleIonBackButton(event: Event): void {
  const backButtonEvent = event as IonBackButtonEvent;
  backButtonEvent.detail.register(10, (processNextHandler) => {
    if (activeView.value === 'favorites') {
      activeView.value = 'week';
      return;
    }
    processNextHandler();
  });
}

function registerHardwareBackButton(): void {
  document.addEventListener('ionBackButton', handleIonBackButton);
  if (!Capacitor.isNativePlatform()) return;

  // Capacitor emits Ionic's prioritized back event when an App listener is registered.
  void CapacitorApp.addListener('backButton', () => {})
    .then((listener) => { nativeBackButtonListener = listener; })
    .catch((error: unknown) => {
      console.error('Échec de l’activation du bouton Retour Android.', error);
      void notify('Bouton Retour Android indisponible.', 'danger');
    });
}

onMounted(() => {
  void loadData();
  registerHardwareBackButton();
});

onBeforeUnmount(() => {
  document.removeEventListener('ionBackButton', handleIonBackButton);
  if (nativeBackButtonListener) void nativeBackButtonListener.remove();
});
</script>
