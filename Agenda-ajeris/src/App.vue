<template>
  <div class="app-frame">
    <header class="topbar">
      <button class="brand" type="button" aria-label="Retour à l'agenda" @click="navigate('agenda')">
        <span class="brand-mark"><ion-icon :icon="schoolOutline" /></span>
        <span class="brand-copy"><strong>ajeris<span>.</span></strong><small>TON CAP, CHAQUE JOUR</small></span>
      </button>
      <button
        class="icon-button reminder-button"
        type="button"
        :aria-label="data.remindersEnabled ? 'Désactiver les rappels' : 'Activer les rappels'"
        :title="data.remindersEnabled ? 'Rappels activés' : 'Activer les rappels'"
        @click="toggleReminders"
      >
        <ion-icon :icon="data.remindersEnabled ? notifications : notificationsOutline" />
        <i v-if="dueSoonCount" class="notification-dot" />
      </button>
    </header>

    <main class="main-content">
      <div v-if="errorMessage" class="notice notice-error" role="alert">{{ errorMessage }}</div>
      <div v-if="toastMessage" class="toast-message" role="status">{{ toastMessage }}</div>

      <template v-if="activeView === 'agenda'">
        <section class="hero">
          <div class="hero-copy">
            <p class="eyebrow light-eyebrow">{{ greeting }}</p>
            <h1>Avance à ton<br />propre rythme.</h1>
            <p>Un petit pas aujourd’hui, une grande réussite demain.</p>
          </div>
          <div class="hero-orbit"><ion-icon :icon="sparklesOutline" /></div>
          <div class="hero-date"><span>{{ todayWeekday }}</span><strong>{{ todayNumber }}</strong><small>{{ todayMonth }}</small></div>
          <div class="hero-decoration decoration-one" />
          <div class="hero-decoration decoration-two" />
        </section>

        <section class="stats-grid" aria-label="Résumé">
          <article class="stat-card">
            <span class="stat-icon blue-icon"><ion-icon :icon="bookOutline" /></span>
            <span class="stat-label">MES MATIÈRES</span>
            <strong>{{ data.subjects.length }}</strong>
          </article>
          <article class="stat-card">
            <span class="stat-icon amber-icon"><ion-icon :icon="listOutline" /></span>
            <span class="stat-label">À TERMINER</span>
            <strong>{{ remainingCount }}</strong>
          </article>
          <article class="stat-card">
            <span class="stat-icon mint-icon"><ion-icon :icon="calendarOutline" /></span>
            <span class="stat-label">AUJOURD’HUI</span>
            <strong>{{ todayTasks.length }}</strong>
          </article>
        </section>

        <section v-if="overdueTasks.length" class="deadline-alert">
          <span class="alert-icon"><ion-icon :icon="alertCircleOutline" /></span>
          <div><strong>{{ overdueTasks.length }} échéance{{ overdueTasks.length > 1 ? 's' : '' }} dépassée{{ overdueTasks.length > 1 ? 's' : '' }}</strong><span>Retrouve-les dans ton agenda et reprends le contrôle.</span></div>
          <button type="button" aria-label="Voir les tâches en retard" @click="selectedDate = today; dateFilter = 'overdue'"><ion-icon :icon="chevronForwardOutline" /></button>
        </section>

        <section class="agenda-section">
          <div class="section-heading">
            <div><p class="eyebrow">TON PLANNING</p><h2>Mon agenda</h2></div>
            <button class="text-button" type="button" @click="selectedDate = today; dateFilter = 'today'">Aujourd’hui</button>
          </div>
          <div class="date-navigator">
            <button class="date-arrow" type="button" aria-label="Jour précédent" @click="moveDate(-1)"><ion-icon :icon="chevronBackOutline" /></button>
            <label class="date-label">
              <ion-icon :icon="calendarClearOutline" />
              <span>{{ selectedDateLabel }}</span>
              <input v-model="selectedDate" type="date" aria-label="Choisir la date de l'agenda" />
            </label>
            <button class="date-arrow" type="button" aria-label="Jour suivant" @click="moveDate(1)"><ion-icon :icon="chevronForwardOutline" /></button>
          </div>

          <div class="agenda-filter" role="group" aria-label="Filtrer l'agenda">
            <button :class="{ active: dateFilter === 'today' }" :aria-pressed="dateFilter === 'today'" type="button" @click="dateFilter = 'today'">Cette journée</button>
            <button :class="{ active: dateFilter === 'overdue' }" :aria-pressed="dateFilter === 'overdue'" type="button" @click="dateFilter = 'overdue'">En retard <span v-if="overdueTasks.length">{{ overdueTasks.length }}</span></button>
            <button :class="{ active: dateFilter === 'completed' }" :aria-pressed="dateFilter === 'completed'" type="button" @click="dateFilter = 'completed'">Terminées <span v-if="completedTasksForSelectedDate.length">{{ completedTasksForSelectedDate.length }}</span></button>
          </div>

          <div v-if="visibleAgendaTasks.length" class="agenda-list">
            <article v-for="task in visibleAgendaTasks" :key="task.id" class="agenda-item" :class="{ completed: task.status === 'done', overdue: isOverdue(task) }">
              <button class="task-check" type="button" :aria-label="task.status === 'done' ? 'Marquer à faire' : 'Marquer comme fini'" @click="toggleTaskStatus(task)">
                <ion-icon :icon="task.status === 'done' ? checkmarkCircle : ellipseOutline" />
              </button>
              <div class="agenda-time">{{ formatTime(dateFilter === 'completed' && task.completedAt ? task.completedAt : task.deadline) }}</div>
              <button class="agenda-task" type="button" @click="openTaskDetails(task)">
                <strong>{{ task.title }}</strong>
                <span>{{ task.kind === 'personal' ? 'Vie personnelle' : subjectName(task.subjectId) }} <i>·</i> {{ taskKindLabel(task.kind) }}</span>
                <span v-if="task.photoAttached || task.audioAttached" class="task-attachment-mark" aria-label="Cette tâche contient des pièces jointes">
                  <ion-icon v-if="task.photoAttached" :icon="imageOutline" />
                  <ion-icon v-if="task.audioAttached" :icon="micOutline" />
                </span>
              </button>
              <button class="task-timer-small" type="button" aria-label="Démarrer le chronomètre" @click="openTimer(task)"><ion-icon :icon="timerOutline" /></button>
            </article>
          </div>
          <div v-else class="empty-card">
            <span class="empty-icon"><ion-icon :icon="checkmarkDoneOutline" /></span>
            <strong>{{ dateFilter === 'overdue' ? 'Aucun retard, bravo !' : dateFilter === 'completed' ? 'Rien de terminé ce jour-là.' : 'Une journée pour respirer.' }}</strong>
            <span>{{ dateFilter === 'overdue' ? 'Tu es à jour dans tes échéances.' : dateFilter === 'completed' ? 'Les tâches terminées à cette date apparaîtront ici.' : 'Aucune tâche prévue. Profite de ce temps ou ajoute une tâche.' }}</span>
            <button v-if="dateFilter !== 'completed'" class="button button-soft" type="button" @click="openTaskEditor()">Ajouter une tâche</button>
          </div>
        </section>

        <section v-if="upcomingTasks.length" class="upcoming-section">
          <div class="section-heading compact-heading"><div><p class="eyebrow">À ANTICIPER</p><h2>Prochaines échéances</h2></div></div>
          <button v-for="task in upcomingTasks.slice(0, 3)" :key="task.id" class="upcoming-row" type="button" @click="openTaskDetails(task)">
            <span class="upcoming-date"><strong>{{ new Date(task.deadline).getDate() }}</strong><small>{{ new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(task.deadline)) }}</small></span>
            <span class="upcoming-copy"><strong>{{ task.title }}</strong><small>{{ subjectName(task.subjectId) }}</small></span>
            <ion-icon :icon="chevronForwardOutline" />
          </button>
        </section>
      </template>

      <template v-else-if="activeView === 'subjects'">
        <section class="page-intro">
          <p class="eyebrow">ORGANISE TON SEMESTRE</p>
          <h1>Mes matières<span>.</span></h1>
          <p>Chaque matière, un objectif de plus vers ta réussite.</p>
          <div class="intro-count"><strong>{{ data.subjects.length }}</strong> matière{{ data.subjects.length === 1 ? '' : 's' }} enregistrée{{ data.subjects.length === 1 ? '' : 's' }}</div>
        </section>
        <div class="section-heading subjects-heading">
          <div><p class="eyebrow">MON PARCOURS</p><h2>Mon semestre</h2></div>
          <button class="button button-primary small-button" type="button" @click="openSubjectEditor()"><ion-icon :icon="addOutline" /> Ajouter</button>
        </div>
        <div v-if="data.subjects.length" class="subject-grid">
          <article v-for="(subject, index) in data.subjects" :key="subject.id" class="subject-card" :class="`subject-tone-${index % 5}`">
            <button class="subject-open" type="button" @click="openSubject(subject)">
              <span class="subject-art"><ion-icon :icon="subjectIcons[index % subjectIcons.length]" /></span>
              <span class="subject-code">{{ subject.semester }} <i>·</i> {{ subject.credits }} crédits</span>
              <strong>{{ subject.name }}</strong>
              <span class="subject-progress"><span class="progress-track"><i :style="{ width: `${subjectProgress(subject.id)}%` }" /></span><small>{{ doneTaskCount(subject.id) }}/{{ subjectTasks(subject.id).length }} terminée{{ subjectTasks(subject.id).length === 1 ? '' : 's' }}</small></span>
            </button>
            <div class="subject-card-footer">
              <button type="button" @click="openSubject(subject)">Voir les tâches <ion-icon :icon="arrowForwardOutline" /></button>
              <button class="subject-edit" type="button" :aria-label="`Modifier ${subject.name}`" @click="openSubjectEditor(subject)"><ion-icon :icon="createOutline" /></button>
            </div>
          </article>
        </div>
        <div v-else class="empty-card subjects-empty">
          <span class="empty-icon"><ion-icon :icon="libraryOutline" /></span><strong>Ton parcours commence ici.</strong>
          <span>Ajoute une matière pour y organiser tes devoirs, tes leçons et tes échéances.</span>
          <button class="button button-primary" type="button" @click="openSubjectEditor()"><ion-icon :icon="addOutline" /> Créer une matière</button>
        </div>
      </template>

      <template v-else-if="activeView === 'subject' && activeSubject">
        <button class="back-link" type="button" @click="navigate('subjects')"><ion-icon :icon="arrowBackOutline" /> Toutes mes matières</button>
        <section class="subject-detail-hero" :class="`subject-tone-${subjectToneIndex(activeSubject.id)}`">
          <div class="detail-hero-top">
            <span class="detail-subject-icon"><ion-icon :icon="bookOutline" /></span>
            <button class="icon-button detail-edit" type="button" :aria-label="`Modifier ${activeSubject.name}`" @click="editActiveSubject"><ion-icon :icon="ellipsisHorizontalOutline" /></button>
          </div>
          <p class="eyebrow">{{ activeSubject.semester }} <i>·</i> {{ activeSubject.credits }} CRÉDITS</p>
          <h1>{{ activeSubject.name }}</h1>
          <div class="detail-progress"><span class="progress-track"><i :style="{ width: `${subjectProgress(activeSubject.id)}%` }" /></span><span>{{ doneTaskCount(activeSubject.id) }} / {{ subjectTasks(activeSubject.id).length }} tâches terminées</span></div>
        </section>
        <div class="section-heading task-section-heading">
          <div><p class="eyebrow">LEÇONS & DEVOIRS</p><h2>À faire</h2></div>
          <button class="button button-primary small-button" type="button" @click="openTaskEditor()"><ion-icon :icon="addOutline" /> Ajouter</button>
        </div>
        <div class="task-kind-filter" role="group" aria-label="Filtrer les tâches de la matière">
          <button :class="{ active: taskFilter === 'all' }" :aria-pressed="taskFilter === 'all'" type="button" @click="taskFilter = 'all'">Tout <span>{{ subjectTasks(activeSubject.id).length }}</span></button>
          <button :class="{ active: taskFilter === 'lesson' }" :aria-pressed="taskFilter === 'lesson'" type="button" @click="taskFilter = 'lesson'"><ion-icon :icon="bookOutline" /> Leçons</button>
          <button :class="{ active: taskFilter === 'assignment' }" :aria-pressed="taskFilter === 'assignment'" type="button" @click="taskFilter = 'assignment'"><ion-icon :icon="documentTextOutline" /> Devoirs</button>
        </div>
        <div v-if="filteredSubjectTasks.length" class="subject-task-list">
          <article v-for="task in filteredSubjectTasks" :key="task.id" class="subject-task-card" :class="{ completed: task.status === 'done' }">
            <button class="task-check" type="button" :aria-label="task.status === 'done' ? 'Marquer à faire' : 'Marquer comme fini'" @click="toggleTaskStatus(task)"><ion-icon :icon="task.status === 'done' ? checkmarkCircle : ellipseOutline" /></button>
            <button class="subject-task-main" type="button" @click="openTaskDetails(task)">
              <span class="task-type-label"><ion-icon :icon="task.kind === 'lesson' ? bookOutline : documentTextOutline" /> {{ task.kind === 'lesson' ? 'LEÇON' : 'DEVOIR' }}</span>
              <strong>{{ task.title }}</strong>
              <span class="task-deadline" :class="{ 'deadline-overdue': isOverdue(task) }"><ion-icon :icon="timeOutline" /> {{ deadlineLabel(task.deadline) }}</span>
              <span v-if="task.photoAttached || task.audioAttached" class="task-attachment-mark" aria-label="Cette tâche contient des pièces jointes">
                <ion-icon v-if="task.photoAttached" :icon="imageOutline" />
                <ion-icon v-if="task.audioAttached" :icon="micOutline" />
              </span>
            </button>
            <div class="subject-task-actions">
              <button type="button" aria-label="Démarrer le chronomètre" @click="openTimer(task)"><ion-icon :icon="timerOutline" /></button>
              <button type="button" aria-label="Modifier la tâche" @click="openTaskEditor(task)"><ion-icon :icon="createOutline" /></button>
              <button type="button" aria-label="Supprimer la tâche" @click="deleteTask(task)"><ion-icon :icon="trashOutline" /></button>
            </div>
          </article>
        </div>
        <div v-else class="empty-card task-empty">
          <span class="empty-icon"><ion-icon :icon="checkmarkDoneOutline" /></span>
          <strong>{{ taskFilter === 'all' ? 'Tout commence par une tâche.' : 'Rien ici pour le moment.' }}</strong>
          <span>Ajoute une leçon ou un devoir avec sa date limite.</span>
          <button class="button button-primary" type="button" @click="openTaskEditor()"><ion-icon :icon="addOutline" /> Ajouter une tâche</button>
        </div>
        <section v-if="doneSubjectTasks.length" class="completed-section">
          <p class="eyebrow">DÉJÀ ACCOMPLI</p>
          <article v-for="task in doneSubjectTasks" :key="task.id" class="completed-row">
            <button class="task-check checked" type="button" aria-label="Remettre à faire" @click="toggleTaskStatus(task)"><ion-icon :icon="checkmarkCircle" /></button>
            <button type="button" @click="openTaskDetails(task)"><span>{{ task.kind === 'lesson' ? 'Leçon' : 'Devoir' }}</span><strong>{{ task.title }}</strong></button>
            <button class="delete-done" type="button" aria-label="Supprimer la tâche" @click="deleteTask(task)"><ion-icon :icon="trashOutline" /></button>
          </article>
        </section>
      </template>
    </main>

    <nav class="bottom-nav" aria-label="Navigation principale">
      <button :class="{ active: activeView === 'agenda' }" :aria-current="activeView === 'agenda' ? 'page' : undefined" type="button" @click="navigate('agenda')"><ion-icon :icon="activeView === 'agenda' ? calendar : calendarOutline" /><span>Agenda</span></button>
      <button :class="{ active: activeView === 'subjects' || activeView === 'subject' }" :aria-current="activeView === 'subjects' || activeView === 'subject' ? 'page' : undefined" type="button" @click="navigate('subjects')"><ion-icon :icon="activeView === 'subjects' || activeView === 'subject' ? book : bookOutline" /><span>Matières</span><i v-if="remainingCount" class="nav-badge">{{ remainingCount }}</i></button>
      <button class="nav-add" type="button" aria-label="Ajouter une tâche" @click="openTaskEditor()"><span><ion-icon :icon="addOutline" /></span></button>
      <button :class="{ active: timerState?.running }" type="button" aria-label="Ouvrir le mode Focus" @click="openFocusMenu"><ion-icon :icon="timerOutline" /><span>{{ timerTask ? timerDisplay : 'Focus' }}</span></button>
      <button :class="{ active: activeView === 'agenda' && dateFilter === 'overdue' }" type="button" @click="selectedDate = today; dateFilter = 'overdue'; navigate('agenda')"><ion-icon :icon="notificationsOutline" /><span>Rappels</span></button>
    </nav>

    <div v-if="showSubjectEditor" class="modal-backdrop" @click.self="closeSubjectEditor">
      <section class="sheet" role="dialog" aria-modal="true" :aria-labelledby="'subject-form-title'">
        <div class="sheet-handle" />
        <div class="sheet-header"><div><p class="eyebrow">{{ editingSubjectId ? 'METTRE À JOUR' : 'NOUVELLE MATIÈRE' }}</p><h2 id="subject-form-title">{{ editingSubjectId ? 'Modifier la matière' : 'Ajouter une matière' }}</h2></div><button class="icon-button close-button" type="button" aria-label="Fermer" @click="closeSubjectEditor"><ion-icon :icon="closeOutline" /></button></div>
        <form class="editor-form" @submit.prevent="saveSubject">
          <label class="field-label">Nom de la matière<input v-model.trim="subjectForm.name" required maxlength="70" placeholder="Ex. Programmation web" /></label>
          <div class="form-row">
            <label class="field-label">Crédits<input v-model.number="subjectForm.credits" type="number" required min="0" max="60" /></label>
            <label class="field-label">Semestre<input v-model.trim="subjectForm.semester" required maxlength="30" placeholder="Ex. S5" /></label>
          </div>
          <button class="button button-primary form-submit" type="submit"><ion-icon :icon="checkmarkOutline" /> {{ editingSubjectId ? 'Enregistrer les modifications' : 'Créer la matière' }}</button>
          <button v-if="editingSubjectId" class="button button-danger-text" type="button" @click="deleteActiveSubject">Supprimer cette matière</button>
        </form>
      </section>
    </div>

    <div v-if="showTaskEditor" class="modal-backdrop" @click.self="closeTaskEditor">
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="task-form-title">
        <div class="sheet-handle" />
        <div class="sheet-header"><div><p class="eyebrow">{{ editingTaskId ? 'METTRE À JOUR' : 'NOUVEL OBJECTIF' }}</p><h2 id="task-form-title">{{ editingTaskId ? 'Modifier la tâche' : 'Ajouter une tâche' }}</h2></div><button class="icon-button close-button" type="button" aria-label="Fermer" @click="closeTaskEditor"><ion-icon :icon="closeOutline" /></button></div>
        <form class="editor-form" @submit.prevent="saveTask">
          <label v-if="taskForm.kind !== 'personal'" class="field-label">Matière<select v-model="taskForm.subjectId" required><option disabled value="">Choisir une matière</option><option v-for="subject in data.subjects" :key="subject.id" :value="subject.id">{{ subject.name }}</option></select></label>
          <label class="field-label">Titre<input v-model.trim="taskForm.title" required maxlength="100" placeholder="Ex. Réviser le chapitre 3" /></label>
          <div class="kind-picker" aria-label="Type de tâche">
            <button :class="{ selected: taskForm.kind === 'lesson' }" type="button" @click="setTaskKind('lesson')"><ion-icon :icon="bookOutline" /> Leçon</button>
            <button :class="{ selected: taskForm.kind === 'assignment' }" type="button" @click="setTaskKind('assignment')"><ion-icon :icon="documentTextOutline" /> Devoir</button>
            <button :class="{ selected: taskForm.kind === 'personal' }" type="button" @click="setTaskKind('personal')"><ion-icon :icon="personOutline" /> Personnel</button>
          </div>
          <label class="field-label">Date et heure limite<input v-model="taskForm.deadline" type="datetime-local" required /></label>
          <label class="field-label">Durée de focus souhaitée<span class="input-suffix"><input v-model.number="taskForm.durationMinutes" type="number" required min="1" max="240" /><span>minutes</span></span></label>
          <label v-if="editingTaskId" class="field-label">Statut<select v-model="taskForm.status"><option value="todo">À faire</option><option value="done">Fini</option></select></label>
          <section class="task-media-section" aria-label="Photo et note audio">
            <div class="media-section-heading">
              <div><strong>Photo et note audio</strong><span>Facultatif · enregistrées sur cet appareil</span></div>
              <ion-icon :icon="attachOutline" />
            </div>
            <div class="media-card">
              <div v-if="photoAttachments.length" class="photo-attachment-grid">
                <div v-for="(photo, index) in photoAttachments" :key="photo.id" class="photo-attachment">
                  <img :src="photo.previewUrl" :alt="`Photo ${index + 1} jointe à la tâche`" />
                  <button type="button" :aria-label="`Retirer la photo ${index + 1}`" @click="removeTaskPhoto(photo.id)"><ion-icon :icon="closeOutline" /></button>
                </div>
              </div>
              <div v-else class="media-empty"><ion-icon :icon="imageOutline" /><span>Aucune photo ajoutée</span></div>
              <div class="media-actions">
                <button type="button" :disabled="mediaLoading" @click="takeTaskPhoto"><ion-icon :icon="cameraOutline" /> Prendre une photo</button>
                <button type="button" :disabled="mediaLoading" @click="chooseTaskPhoto"><ion-icon :icon="imagesOutline" /> Galerie</button>
                <span v-if="photoAttachments.length" class="media-count">{{ photoAttachments.length }} photo{{ photoAttachments.length > 1 ? 's' : '' }}</span>
              </div>
            </div>
            <input ref="photoCaptureInput" class="file-input-hidden" type="file" accept="image/*" capture="environment" aria-hidden="true" tabindex="-1" @change="handlePhotoFile" />
            <input ref="photoGalleryInput" class="file-input-hidden" type="file" accept="image/*" multiple aria-hidden="true" tabindex="-1" @change="handlePhotoFile" />
            <div class="media-card">
              <div v-if="audioAttachments.length" class="audio-attachment-list">
                <div v-for="(audio, index) in audioAttachments" :key="audio.id" class="audio-attachment">
                  <div class="audio-attachment-heading"><strong>Note audio {{ index + 1 }}</strong><button type="button" :aria-label="`Retirer la note audio ${index + 1}`" @click="removeTaskAudio(audio.id)"><ion-icon :icon="closeOutline" /></button></div>
                  <audio class="audio-player" :src="audio.previewUrl" controls :aria-label="`Écouter la note audio ${index + 1}`" />
                </div>
              </div>
              <div v-else class="media-empty"><ion-icon :icon="micOutline" /><span>Aucune note audio</span></div>
              <div class="media-actions">
                <button v-if="!isRecording" type="button" :disabled="mediaLoading" @click="startAudioRecording"><ion-icon :icon="micOutline" /> Ajouter une note audio</button>
                <button v-else type="button" class="recording-action" @click="stopAudioRecording"><ion-icon :icon="stopCircleOutline" /> Arrêter · {{ recordingDurationLabel }}</button>
                <span v-if="audioAttachments.length" class="media-count">{{ audioAttachments.length }} note{{ audioAttachments.length > 1 ? 's' : '' }}</span>
              </div>
            </div>
            <p v-if="mediaLoading" class="media-status" role="status">Chargement des pièces jointes…</p>
            <p v-if="mediaError" class="media-error" role="alert">{{ mediaError }}</p>
          </section>
          <p class="form-hint"><ion-icon :icon="notificationsOutline" /> Un rappel sera programmé à l’échéance si les notifications sont activées.</p>
          <button class="button button-primary form-submit" type="submit" :disabled="mediaLoading || isRecording"><ion-icon :icon="checkmarkOutline" /> {{ editingTaskId ? 'Enregistrer la tâche' : 'Ajouter à mon agenda' }}</button>
          <button v-if="editingTaskId" class="button button-danger-text" type="button" @click="deleteEditingTask">Supprimer cette tâche</button>
        </form>
      </section>
    </div>

    <div v-if="showTaskDetails && detailsTask" class="modal-backdrop" @click.self="closeTaskDetails">
      <section class="sheet task-details-sheet" role="dialog" aria-modal="true" aria-labelledby="task-details-title">
        <div class="sheet-handle" />
        <div class="sheet-header">
          <div>
            <p class="eyebrow">{{ taskKindLabel(detailsTask.kind) }} · {{ detailsTask.status === 'done' ? 'TERMINÉE' : 'À FAIRE' }}</p>
            <h2 id="task-details-title">{{ detailsTask.title }}</h2>
          </div>
          <button class="icon-button close-button" type="button" aria-label="Fermer les détails" @click="closeTaskDetails"><ion-icon :icon="closeOutline" /></button>
        </div>
        <dl class="task-detail-grid">
          <div><dt>Matière</dt><dd>{{ subjectName(detailsTask.subjectId) }}</dd></div>
          <div><dt>Échéance</dt><dd>{{ deadlineLabel(detailsTask.deadline) }}</dd></div>
          <div><dt>Durée de focus</dt><dd>{{ detailsTask.durationMinutes }} min</dd></div>
          <div v-if="detailsTask.completedAt"><dt>Terminée le</dt><dd>{{ fullDateTimeLabel(detailsTask.completedAt) }}</dd></div>
        </dl>
        <section class="task-detail-media">
          <div class="detail-section-heading"><h3>Photos</h3><span>{{ detailPhotos.length }}</span></div>
          <p v-if="detailsLoading" class="media-status">Chargement des pièces jointes…</p>
          <p v-else-if="!detailPhotos.length" class="detail-empty-media">Aucune photo jointe.</p>
          <div v-else class="detail-photo-grid">
            <article v-for="(photo, index) in detailPhotos" :key="photo.id" class="detail-photo">
              <img :src="photo.previewUrl" :alt="`Photo ${index + 1} de ${detailsTask.title}`" />
              <button class="button button-soft detail-download-button" type="button" @click="downloadTaskPhoto(photo, index)">
                <ion-icon :icon="downloadOutline" /> Enregistrer
              </button>
            </article>
          </div>
        </section>
        <section class="task-detail-media">
          <div class="detail-section-heading"><h3>Notes audio</h3><span>{{ detailAudios.length }}</span></div>
          <p v-if="detailsLoading" class="media-status">Chargement des pièces jointes…</p>
          <p v-else-if="!detailAudios.length" class="detail-empty-media">Aucune note audio jointe.</p>
          <div v-else class="detail-audio-list">
            <audio v-for="(audio, index) in detailAudios" :key="audio.id" class="audio-player" :src="audio.previewUrl" controls :aria-label="`Écouter la note audio ${index + 1}`" />
          </div>
        </section>
        <p v-if="detailsError" class="media-error" role="alert">{{ detailsError }}</p>
        <button class="button button-primary form-submit" type="button" @click="editTaskFromDetails"><ion-icon :icon="createOutline" /> Modifier la tâche</button>
      </section>
    </div>

    <div v-if="showFocusPicker" class="modal-backdrop" @click.self="closeFocusPicker">
      <section class="sheet focus-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="focus-picker-title">
        <div class="sheet-handle" />
        <div class="sheet-header">
          <div><p class="eyebrow">MODE CONCENTRATION</p><h2 id="focus-picker-title">Choisir une tâche</h2></div>
          <button class="icon-button close-button" type="button" aria-label="Fermer" @click="closeFocusPicker"><ion-icon :icon="closeOutline" /></button>
        </div>
        <div v-if="focusTasks.length" class="focus-task-list">
          <button v-for="task in focusTasks" :key="task.id" class="focus-task-option" type="button" @click="selectFocusTask(task)">
            <span class="focus-task-icon"><ion-icon :icon="task.kind === 'lesson' ? bookOutline : task.kind === 'assignment' ? documentTextOutline : personOutline" /></span>
            <span class="focus-task-copy">
              <strong>{{ task.title }}</strong>
              <small>{{ subjectName(task.subjectId) }} · {{ taskKindLabel(task.kind) }}</small>
              <small>{{ deadlineLabel(task.deadline) }}</small>
            </span>
            <ion-icon class="focus-task-arrow" :icon="chevronForwardOutline" />
          </button>
        </div>
        <div v-else class="focus-empty">
          <span class="empty-icon"><ion-icon :icon="timerOutline" /></span>
          <strong>Aucune tâche à mettre au focus</strong>
          <span>Ajoute une tâche pour démarrer une session de concentration.</span>
          <button class="button button-primary" type="button" @click="addTaskForFocus"><ion-icon :icon="addOutline" /> Ajouter une tâche</button>
        </div>
      </section>
    </div>

    <div v-if="showTimer && timerTask" class="modal-backdrop timer-backdrop" @click.self="closeTimer">
      <section class="timer-sheet" role="dialog" aria-modal="true" aria-labelledby="timer-title">
        <button class="icon-button timer-close" type="button" aria-label="Fermer le chronomètre" @click="closeTimer"><ion-icon :icon="closeOutline" /></button>
        <span class="timer-emblem"><ion-icon :icon="timerOutline" /></span>
        <p class="eyebrow">MODE CONCENTRATION</p>
        <h2 id="timer-title">{{ timerTask.title }}</h2>
        <span class="timer-subject">{{ subjectName(timerTask.subjectId) }}</span>
        <div class="timer-circle" :class="{ running: timerState?.running }"><div><strong>{{ timerDisplay }}</strong><span>{{ timerState?.running ? 'CONCENTRATION' : timerState?.started ? timerState.remainingSeconds ? 'EN PAUSE' : 'SESSION TERMINÉE' : 'PRÊT À DÉMARRER' }}</span></div></div>
        <label v-if="!timerState?.running" class="timer-config">Durée de la session<input v-model.number="timerMinutes" type="number" min="1" max="240" @input="updateTimerDuration" /><span>min</span></label>
        <div class="timer-actions">
          <button v-if="timerState?.running" class="button button-primary timer-main-action" type="button" @click="pauseTimer"><ion-icon :icon="pauseOutline" /> Mettre en pause</button>
          <button v-else class="button button-primary timer-main-action" type="button" @click="startTimer"><ion-icon :icon="playOutline" /> {{ timerState?.started ? 'Reprendre' : 'Démarrer' }}</button>
          <button v-if="timerState?.started" class="timer-reset" type="button" @click="resetTimer">Réinitialiser</button>
        </div>
        <p class="timer-encouragement">Une chose à la fois. Tu es capable.</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { App as CapacitorApp } from '@capacitor/app';
import { Camera } from '@capacitor/camera';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { LocalNotifications } from '@capacitor/local-notifications';
import { VoiceRecorder } from 'capacitor-voice-recorder';
import { IonIcon } from '@ionic/vue';
import {
  addOutline, alertCircleOutline, arrowBackOutline, arrowForwardOutline, book, bookOutline,
  attachOutline, cameraOutline, calendar, calendarClearOutline, calendarOutline, checkmarkCircle, checkmarkDoneOutline,
  checkmarkOutline, chevronBackOutline, chevronForwardOutline, closeOutline, codeSlashOutline, downloadOutline,
  createOutline, documentTextOutline, ellipseOutline, ellipsisHorizontalOutline, flaskOutline,
  calculatorOutline, imageOutline, imagesOutline, languageOutline, libraryOutline, listOutline, micOutline,
  notifications, notificationsOutline, pauseOutline, playOutline, schoolOutline, sparklesOutline,
  stopCircleOutline, timeOutline, timerOutline, trashOutline, personOutline,
} from 'ionicons/icons';
import { deleteTaskMedia, getTaskMedia, saveTaskAttachments, type TaskMediaAttachment } from './mediaStore';
import type { AppData, StudyTask, Subject, SubjectInput, TaskInput, TaskKind } from './types';

type View = 'agenda' | 'subjects' | 'subject';
type AgendaFilter = 'today' | 'overdue' | 'completed';
interface TimerState { taskId: string; remainingSeconds: number; endsAt: number | null; running: boolean; started: boolean; }
interface MediaAttachmentView extends TaskMediaAttachment { previewUrl: string; }

const storageKey = 'agenda-ajeris-data-v1';
const timerStorageKey = 'agenda-ajeris-timer-v1';
const scheduledNotificationStorageKey = 'agenda-ajeris-notification-ids-v1';
const subjectIcons = [bookOutline, flaskOutline, codeSlashOutline, calculatorOutline, languageOutline];
const today = localDateString(new Date());
const data = reactive<AppData>({ subjects: [], tasks: [], remindersEnabled: false });
const activeView = ref<View>('agenda');
const activeSubjectId = ref('');
const selectedDate = ref(today);
const dateFilter = ref<AgendaFilter>('today');
const taskFilter = ref<'all' | TaskKind>('all');
const showSubjectEditor = ref(false);
const showTaskEditor = ref(false);
const showTaskDetails = ref(false);
const showTimer = ref(false);
const showFocusPicker = ref(false);
const editingSubjectId = ref('');
const editingTaskId = ref('');
const detailsTaskId = ref('');
const errorMessage = ref('');
const toastMessage = ref('');
const mediaError = ref('');
const photoAttachments = ref<MediaAttachmentView[]>([]);
const audioAttachments = ref<MediaAttachmentView[]>([]);
const mediaLoading = ref(false);
const mediaLoadFailed = ref(false);
const detailsLoading = ref(false);
const detailsError = ref('');
const detailPhotos = ref<MediaAttachmentView[]>([]);
const detailAudios = ref<MediaAttachmentView[]>([]);
const isRecording = ref(false);
const recordingSeconds = ref(0);
const photoCaptureInput = ref<HTMLInputElement | null>(null);
const photoGalleryInput = ref<HTMLInputElement | null>(null);
const timerMinutes = ref(25);
const timerState = ref<TimerState | null>(null);
let timerTick: ReturnType<typeof setInterval> | undefined;
let toastTimeout: ReturnType<typeof setTimeout> | undefined;
let reminderTick: ReturnType<typeof setInterval> | undefined;
let recordingTick: ReturnType<typeof setInterval> | undefined;
let nativeBackButtonListener: PluginListenerHandle | undefined;
let mediaLoadVersion = 0;
let detailsLoadVersion = 0;
let mediaTaskId = '';

interface IonBackButtonEvent extends CustomEvent {
  detail: {
    register(priority: number, handler: (processNextHandler: () => void) => void): void;
  };
}

const subjectForm = reactive<SubjectInput>({ name: '', credits: 3, semester: 'S1' });
const taskForm = reactive<TaskInput>({
  subjectId: '', title: '', kind: 'assignment', status: 'todo',
  deadline: defaultDeadline(), durationMinutes: 25,
});

const activeSubject = computed(() => data.subjects.find((subject) => subject.id === activeSubjectId.value) ?? null);
const remainingCount = computed(() => data.tasks.filter((task) => task.status === 'todo').length);
const todayTasks = computed(() => data.tasks.filter((task) => task.status === 'todo' && localDateString(new Date(task.deadline)) === today));
const overdueTasks = computed(() => data.tasks.filter(isOverdue).sort((a, b) => a.deadline.localeCompare(b.deadline)));
const upcomingTasks = computed(() => data.tasks.filter((task) => task.status === 'todo' && task.deadline > new Date().toISOString()).sort((a, b) => a.deadline.localeCompare(b.deadline)));
const completedTasksForSelectedDate = computed(() => data.tasks
  .filter((task) => task.status === 'done' && task.completedAt && localDateString(new Date(task.completedAt)) === selectedDate.value)
  .sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? '')));
const dueSoonCount = computed(() => overdueTasks.value.length + todayTasks.value.length);
const visibleAgendaTasks = computed(() => {
  if (dateFilter.value === 'overdue') return overdueTasks.value;
  if (dateFilter.value === 'completed') return completedTasksForSelectedDate.value;
  return data.tasks
    .filter((task) => localDateString(new Date(task.deadline)) === selectedDate.value)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
});
const filteredSubjectTasks = computed(() => {
  const subjectId = activeSubject.value?.id;
  return subjectId
    ? subjectTasks(subjectId).filter((task) => task.status === 'todo' && (taskFilter.value === 'all' || task.kind === taskFilter.value))
    : [];
});
const doneSubjectTasks = computed(() => {
  const subjectId = activeSubject.value?.id;
  return subjectId ? subjectTasks(subjectId).filter((task) => task.status === 'done') : [];
});
const focusTasks = computed(() => data.tasks
  .filter((task) => task.status === 'todo')
  .sort((a, b) => a.deadline.localeCompare(b.deadline)));
const timerTask = computed(() => timerState.value ? data.tasks.find((task) => task.id === timerState.value?.taskId) ?? null : null);
const detailsTask = computed(() => data.tasks.find((task) => task.id === detailsTaskId.value) ?? null);
const timerDisplay = computed(() => {
  const seconds = timerState.value?.remainingSeconds ?? timerMinutes.value * 60;
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
});
const recordingDurationLabel = computed(() => formatDuration(recordingSeconds.value));
const selectedDateLabel = computed(() => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${selectedDate.value}T12:00:00`)));
const todayWeekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(new Date(`${today}T12:00:00`));
const todayNumber = new Intl.DateTimeFormat('fr-FR', { day: '2-digit' }).format(new Date(`${today}T12:00:00`));
const todayMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date(`${today}T12:00:00`));
const greeting = new Date().getHours() < 12 ? 'BONJOUR, PRÊT·E À APPRENDRE ?' : new Date().getHours() < 18 ? 'BEL APRÈS-MIDI, CONTINUE !' : 'CHAQUE EFFORT COMPTE.';

function localDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function defaultDeadline(): string {
  const date = new Date();
  date.setHours(18, 0, 0, 0);
  return `${localDateString(date)}T18:00`;
}

function dateTimeLocal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return defaultDeadline();
  return `${localDateString(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function loadData(): void {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return;
  try {
    const saved = JSON.parse(raw) as AppData;
    if (!Array.isArray(saved.subjects) || !Array.isArray(saved.tasks) || typeof saved.remindersEnabled !== 'boolean') {
      throw new Error('Les données enregistrées ne sont pas au format attendu.');
    }
    data.subjects = saved.subjects;
    data.tasks = saved.tasks;
    data.remindersEnabled = saved.remindersEnabled;
  } catch (error) {
    errorMessage.value = error instanceof Error ? `Impossible de lire tes données : ${error.message}` : 'Impossible de lire tes données enregistrées.';
  }
}

function persistData(): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    errorMessage.value = '';
  } catch (error) {
    errorMessage.value = error instanceof Error ? `Enregistrement impossible : ${error.message}` : 'Enregistrement local impossible.';
    throw error;
  }
}

function subjectTasks(subjectId: string): StudyTask[] {
  return data.tasks.filter((task) => task.subjectId === subjectId).sort((a, b) => a.deadline.localeCompare(b.deadline));
}

function subjectName(subjectId: string): string {
  return subjectId ? data.subjects.find((subject) => subject.id === subjectId)?.name ?? 'Matière supprimée' : 'Vie personnelle';
}

function taskKindLabel(kind: TaskKind): string {
  if (kind === 'lesson') return 'Leçon';
  if (kind === 'assignment') return 'Devoir';
  return 'Personnel';
}

function doneTaskCount(subjectId: string): number {
  return subjectTasks(subjectId).filter((task) => task.status === 'done').length;
}

function subjectProgress(subjectId: string): number {
  const tasks = subjectTasks(subjectId);
  return tasks.length ? Math.round((doneTaskCount(subjectId) / tasks.length) * 100) : 0;
}

function subjectToneIndex(subjectId: string): number {
  return Math.max(0, data.subjects.findIndex((subject) => subject.id === subjectId)) % 5;
}

function isOverdue(task: StudyTask): boolean {
  return task.status === 'todo' && new Date(task.deadline).getTime() < Date.now();
}

function formatTime(deadline: string): string {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(deadline));
}

function deadlineLabel(deadline: string): string {
  const date = new Date(deadline);
  const day = localDateString(date);
  const prefix = day === today ? "Aujourd’hui" : day < today
    ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date)
    : new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
  return `${prefix} · ${formatTime(deadline)}`;
}

function formatDuration(totalSeconds: number): string {
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function clearTaskAttachments(): void {
  mediaLoadVersion += 1;
  for (const attachment of [...photoAttachments.value, ...audioAttachments.value]) {
    URL.revokeObjectURL(attachment.previewUrl);
  }
  photoAttachments.value = [];
  audioAttachments.value = [];
  mediaLoading.value = false;
  mediaLoadFailed.value = false;
  mediaError.value = '';
}

function viewAttachment(attachment: TaskMediaAttachment): MediaAttachmentView {
  return { ...attachment, previewUrl: URL.createObjectURL(attachment.blob) };
}

function addTaskAttachment(kind: 'photo' | 'audio', blob: Blob, durationSeconds?: number): void {
  if (!mediaTaskId) throw new Error('La tâche doit être enregistrée avant d’ajouter une pièce jointe.');
  const attachment: MediaAttachmentView = {
    id: `${mediaTaskId}:${kind}:${newId()}`,
    blob,
    durationSeconds,
    previewUrl: URL.createObjectURL(blob),
  };
  if (kind === 'photo') photoAttachments.value.push(attachment);
  else audioAttachments.value.push(attachment);
}

function reportMediaError(action: string, error: unknown): void {
  console.error(action, error);
  const reason = error instanceof Error ? ` ${error.message}` : '';
  mediaError.value = `${action}${reason}`;
}

async function cameraPhotoBlob(media: { uri?: string; webPath?: string }): Promise<Blob> {
  const source = media.webPath ?? (media.uri ? Capacitor.convertFileSrc(media.uri) : '');
  if (!source) throw new Error('La photo choisie ne peut pas être ouverte.');
  const response = await fetch(source);
  if (!response.ok) throw new Error('Impossible de lire la photo choisie.');
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw new Error('Le fichier sélectionné n’est pas une image.');
  return blob;
}

async function takeTaskPhoto(): Promise<void> {
  mediaError.value = '';
  if (!Capacitor.isNativePlatform()) {
    photoCaptureInput.value?.click();
    return;
  }
  try {
    const photo = await Camera.takePhoto({ quality: 75, targetWidth: 1600, targetHeight: 1600 });
    addTaskAttachment('photo', await cameraPhotoBlob(photo));
  } catch (error) {
    reportMediaError('Impossible de prendre la photo.', error);
  }
}

async function chooseTaskPhoto(): Promise<void> {
  mediaError.value = '';
  if (!Capacitor.isNativePlatform()) {
    photoGalleryInput.value?.click();
    return;
  }
  try {
    const selection = await Camera.chooseFromGallery({ allowMultipleSelection: true });
    const photos = await Promise.all(selection.results.map(cameraPhotoBlob));
    for (const photo of photos) addTaskAttachment('photo', photo);
  } catch (error) {
    reportMediaError('Impossible de choisir la photo.', error);
  }
}

function handlePhotoFile(event: Event): void {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (!files.length) return;
  if (files.some((file) => !file.type.startsWith('image/'))) {
    mediaError.value = 'Le fichier sélectionné n’est pas une image.';
    return;
  }
  mediaError.value = '';
  for (const file of files) addTaskAttachment('photo', file);
}

function removeTaskPhoto(id: string): void {
  const attachment = photoAttachments.value.find((item) => item.id === id);
  if (attachment) URL.revokeObjectURL(attachment.previewUrl);
  photoAttachments.value = photoAttachments.value.filter((item) => item.id !== id);
  mediaError.value = '';
}

async function startAudioRecording(): Promise<void> {
  mediaError.value = '';
  try {
    const capability = await VoiceRecorder.canDeviceVoiceRecord();
    if (!capability.value) throw new Error('Cet appareil ne permet pas l’enregistrement audio.');
    let permission = await VoiceRecorder.hasAudioRecordingPermission();
    if (!permission.value) permission = await VoiceRecorder.requestAudioRecordingPermission();
    if (!permission.value) throw new Error('Autorise l’accès au microphone pour enregistrer une note audio.');
    await VoiceRecorder.startRecording();
    recordingSeconds.value = 0;
    isRecording.value = true;
    recordingTick = setInterval(() => { recordingSeconds.value += 1; }, 1000);
  } catch (error) {
    reportMediaError('Impossible de démarrer l’enregistrement audio.', error);
  }
}

async function stopAudioRecording(): Promise<void> {
  mediaError.value = '';
  try {
    const recording = await VoiceRecorder.stopRecording();
    const base64 = recording.value.recordDataBase64;
    if (!base64) throw new Error('Aucun fichier audio n’a été créé.');
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    addTaskAttachment(
      'audio',
      new Blob([bytes], { type: recording.value.mimeType || 'audio/webm' }),
      Math.max(1, Math.round(recording.value.msDuration / 1000)),
    );
    isRecording.value = false;
    if (recordingTick) clearInterval(recordingTick);
    recordingTick = undefined;
  } catch (error) {
    reportMediaError('Impossible d’arrêter l’enregistrement audio.', error);
  }
}

function removeTaskAudio(id: string): void {
  const attachment = audioAttachments.value.find((item) => item.id === id);
  if (attachment) URL.revokeObjectURL(attachment.previewUrl);
  audioAttachments.value = audioAttachments.value.filter((item) => item.id !== id);
  mediaError.value = '';
}

async function loadTaskAttachments(task: StudyTask): Promise<void> {
  if (!task.photoAttached && !task.audioAttached) return;
  const loadVersion = ++mediaLoadVersion;
  mediaLoading.value = true;
  mediaError.value = '';
  try {
    const [photo, audio] = await Promise.all([
      getTaskMedia(task.id, 'photo'),
      getTaskMedia(task.id, 'audio'),
    ]);
    if (loadVersion !== mediaLoadVersion || !showTaskEditor.value || editingTaskId.value !== task.id) return;
    photoAttachments.value = photo.map(viewAttachment);
    audioAttachments.value = audio.map(viewAttachment);
  } catch (error) {
    if (loadVersion === mediaLoadVersion) {
      mediaLoadFailed.value = true;
      reportMediaError('Impossible de charger les pièces jointes.', error);
    }
  } finally {
    if (loadVersion === mediaLoadVersion) mediaLoading.value = false;
  }
}

function clearTaskDetailsMedia(): void {
  detailsLoadVersion += 1;
  for (const attachment of [...detailPhotos.value, ...detailAudios.value]) {
    URL.revokeObjectURL(attachment.previewUrl);
  }
  detailPhotos.value = [];
  detailAudios.value = [];
  detailsLoading.value = false;
  detailsError.value = '';
}

async function loadTaskDetailsMedia(task: StudyTask): Promise<void> {
  if (!task.photoAttached && !task.audioAttached) return;
  const loadVersion = ++detailsLoadVersion;
  detailsLoading.value = true;
  try {
    const [photos, audios] = await Promise.all([
      getTaskMedia(task.id, 'photo'),
      getTaskMedia(task.id, 'audio'),
    ]);
    if (loadVersion !== detailsLoadVersion || !showTaskDetails.value || detailsTaskId.value !== task.id) return;
    detailPhotos.value = photos.map(viewAttachment);
    detailAudios.value = audios.map(viewAttachment);
  } catch (error) {
    if (loadVersion === detailsLoadVersion) {
      console.error('Impossible de charger les médias des détails.', error);
      detailsError.value = `Impossible de charger les pièces jointes : ${error instanceof Error ? error.message : 'erreur de stockage.'}`;
    }
  } finally {
    if (loadVersion === detailsLoadVersion) detailsLoading.value = false;
  }
}

function openTaskDetails(task: StudyTask): void {
  clearTaskDetailsMedia();
  detailsTaskId.value = task.id;
  showTaskDetails.value = true;
  void loadTaskDetailsMedia(task);
}

function closeTaskDetails(): void {
  clearTaskDetailsMedia();
  showTaskDetails.value = false;
  detailsTaskId.value = '';
}

function editTaskFromDetails(): void {
  const task = detailsTask.value;
  if (!task) return;
  closeTaskDetails();
  openTaskEditor(task);
}

function fullDateTimeLabel(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(value));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Le fichier image n’a pas pu être converti.'));
        return;
      }
      const separator = reader.result.indexOf(',');
      if (separator < 0) {
        reject(new Error('Le format de l’image est invalide.'));
        return;
      }
      resolve(reader.result.slice(separator + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Impossible de lire le fichier image.'));
    reader.readAsDataURL(blob);
  });
}

async function downloadTaskPhoto(photo: MediaAttachmentView, index: number): Promise<void> {
  const task = detailsTask.value;
  if (!task) return;
  detailsError.value = '';
  const extension = photo.blob.type.split('/')[1]?.replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '') || 'jpg';
  const safeTitle = task.title.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'tache';
  const filename = `${safeTitle}-photo-${index + 1}.${extension}`;
  try {
    if (Capacitor.isNativePlatform()) {
      await Filesystem.writeFile({
        path: `Ajeris/${filename}`,
        data: await blobToBase64(photo.blob),
        directory: Directory.Documents,
        recursive: true,
      });
      announce('Image enregistrée dans Documents/Ajeris sur ton appareil.');
      return;
    }
    const url = URL.createObjectURL(photo.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Téléchargement de l’image lancé.');
  } catch (error) {
    console.error('Impossible d’enregistrer la photo.', error);
    detailsError.value = `Impossible d’enregistrer la photo : ${error instanceof Error ? error.message : 'erreur de stockage.'}`;
  }
}

function navigate(view: View): void {
  activeView.value = view;
  if (view !== 'subject') activeSubjectId.value = '';
}

function openSubject(subject: Subject): void {
  activeSubjectId.value = subject.id;
  activeView.value = 'subject';
  taskFilter.value = 'all';
}

function moveDate(offset: number): void {
  const date = new Date(`${selectedDate.value}T12:00:00`);
  date.setDate(date.getDate() + offset);
  selectedDate.value = localDateString(date);
  dateFilter.value = 'today';
}

function announce(message: string): void {
  toastMessage.value = message;
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toastMessage.value = ''; }, 2600);
}

function openSubjectEditor(subject?: Subject): void {
  editingSubjectId.value = subject?.id ?? '';
  subjectForm.name = subject?.name ?? '';
  subjectForm.credits = subject?.credits ?? 3;
  subjectForm.semester = subject?.semester ?? 'S1';
  showSubjectEditor.value = true;
}

function editActiveSubject(): void {
  const subject = activeSubject.value;
  if (subject) openSubjectEditor(subject);
}

function closeSubjectEditor(): void {
  showSubjectEditor.value = false;
  editingSubjectId.value = '';
}

function saveSubject(): void {
  const name = subjectForm.name.trim();
  const semester = subjectForm.semester.trim();
  if (!name || !semester || !Number.isInteger(subjectForm.credits) || subjectForm.credits < 0 || subjectForm.credits > 60) {
    announce('Vérifie le nom, les crédits et le semestre.');
    return;
  }
  if (editingSubjectId.value) {
    const subject = data.subjects.find((item) => item.id === editingSubjectId.value);
    if (subject) Object.assign(subject, { name, credits: subjectForm.credits, semester });
    announce('Matière mise à jour.');
  } else {
    data.subjects.push({ id: newId(), name, credits: subjectForm.credits, semester });
    announce('Matière ajoutée à ton parcours.');
  }
  persistData();
  closeSubjectEditor();
}

async function deleteActiveSubject(): Promise<void> {
  const subject = data.subjects.find((item) => item.id === editingSubjectId.value);
  if (!subject || !window.confirm(`Supprimer « ${subject.name} » et toutes ses tâches ? Cette action est définitive.`)) return;
  const deletedTasks = data.tasks.filter((task) => task.subjectId === subject.id);
  try {
    await Promise.all(deletedTasks
      .filter((task) => task.photoAttached || task.audioAttached)
      .map((task) => deleteTaskMedia(task.id)));
  } catch (error) {
    console.error('Impossible de supprimer les pièces jointes de la matière.', error);
    errorMessage.value = `Impossible de supprimer les pièces jointes : ${error instanceof Error ? error.message : 'erreur de stockage.'}`;
    return;
  }
  const deletedTaskIds = new Set(deletedTasks.map((task) => task.id));
  data.tasks = data.tasks.filter((task) => task.subjectId !== subject.id);
  data.subjects = data.subjects.filter((item) => item.id !== subject.id);
  if (timerState.value && deletedTaskIds.has(timerState.value.taskId)) resetTimer();
  persistData();
  closeSubjectEditor();
  navigate('subjects');
  void syncNotifications();
  announce('Matière supprimée.');
}

function openTaskEditor(task?: StudyTask): void {
  clearTaskAttachments();
  editingTaskId.value = task?.id ?? '';
  mediaTaskId = task?.id ?? newId();
  taskForm.subjectId = task?.subjectId ?? activeSubject.value?.id ?? data.subjects[0]?.id ?? '';
  taskForm.title = task?.title ?? '';
  taskForm.kind = task?.kind ?? (data.subjects.length ? 'assignment' : 'personal');
  taskForm.status = task?.status ?? 'todo';
  taskForm.deadline = task ? dateTimeLocal(task.deadline) : defaultDeadline();
  taskForm.durationMinutes = task?.durationMinutes ?? 25;
  showTaskEditor.value = true;
  if (task) void loadTaskAttachments(task);
}

function closeTaskEditor(): void {
  if (isRecording.value) {
    announce('Arrête l’enregistrement audio avant de fermer cette tâche.');
    return;
  }
  clearTaskAttachments();
  showTaskEditor.value = false;
  editingTaskId.value = '';
  mediaTaskId = '';
}

function setTaskKind(kind: TaskKind): void {
  taskForm.kind = kind;
  if (kind === 'personal') {
    taskForm.subjectId = '';
  } else if (!taskForm.subjectId) {
    taskForm.subjectId = activeSubject.value?.id ?? data.subjects[0]?.id ?? '';
  }
}

async function saveTask(): Promise<void> {
  if (mediaLoading.value || isRecording.value) {
    announce('Attends la fin du chargement ou arrête l’enregistrement audio.');
    return;
  }
  const title = taskForm.title.trim();
  const deadlineDate = new Date(taskForm.deadline);
  const validSubject = taskForm.kind === 'personal' || data.subjects.some((subject) => subject.id === taskForm.subjectId);
  if (!title || !validSubject || Number.isNaN(deadlineDate.getTime()) || !Number.isInteger(taskForm.durationMinutes) || taskForm.durationMinutes < 1 || taskForm.durationMinutes > 240) {
    announce('Vérifie le titre, la matière, la date et la durée.');
    return;
  }
  const taskId = editingTaskId.value || mediaTaskId || newId();
  const existingTask = editingTaskId.value
    ? data.tasks.find((item) => item.id === editingTaskId.value)
    : undefined;
  if (mediaLoadFailed.value && (existingTask?.photoAttached || existingTask?.audioAttached)) {
    announce('Les pièces jointes n’ont pas pu être chargées. Ferme puis rouvre la tâche avant de la modifier.');
    return;
  }
  if (photoAttachments.value.length || audioAttachments.value.length || existingTask?.photoAttached || existingTask?.audioAttached) {
    try {
      await saveTaskAttachments(
        taskId,
        photoAttachments.value.map(({ id, blob, durationSeconds }) => ({ id, blob, durationSeconds })),
        audioAttachments.value.map(({ id, blob, durationSeconds }) => ({ id, blob, durationSeconds })),
      );
    } catch (error) {
      reportMediaError('Impossible d’enregistrer les pièces jointes.', error);
      return;
    }
  }
  const value: StudyTask = {
    ...taskForm,
    id: taskId,
    title,
    deadline: deadlineDate.toISOString(),
    photoAttached: photoAttachments.value.length > 0,
    audioAttached: audioAttachments.value.length > 0,
    audioDurationSeconds: audioAttachments.value.reduce((total, audio) => total + (audio.durationSeconds ?? 0), 0) || undefined,
    completedAt: taskForm.status === 'done'
      ? existingTask?.status === 'done' ? existingTask.completedAt : new Date().toISOString()
      : undefined,
  };
  if (editingTaskId.value) {
    const task = data.tasks.find((item) => item.id === editingTaskId.value);
    if (task) Object.assign(task, value);
    announce('Tâche mise à jour.');
  } else {
    data.tasks.push(value);
    announce('Tâche ajoutée à ton agenda.');
  }
  selectedDate.value = taskForm.deadline.slice(0, 10);
  dateFilter.value = 'today';
  persistData();
  closeTaskEditor();
  void syncNotifications();
}

function toggleTaskStatus(task: StudyTask): void {
  if (task.status === 'done') {
    task.status = 'todo';
    task.completedAt = undefined;
  } else {
    task.status = 'done';
    task.completedAt = new Date().toISOString();
  }
  persistData();
  void syncNotifications();
  announce(task.status === 'done' ? 'Bien joué, tâche terminée !' : 'Tâche remise dans ta liste.');
}

async function deleteTask(task: StudyTask, closeEditor = false): Promise<void> {
  if (!window.confirm(`Supprimer « ${task.title} » ?`)) return;
  if (task.photoAttached || task.audioAttached) {
    try {
      await deleteTaskMedia(task.id);
    } catch (error) {
      console.error('Impossible de supprimer les pièces jointes de la tâche.', error);
      errorMessage.value = `Impossible de supprimer les pièces jointes : ${error instanceof Error ? error.message : 'erreur de stockage.'}`;
      return;
    }
  }
  data.tasks = data.tasks.filter((item) => item.id !== task.id);
  if (timerState.value?.taskId === task.id) resetTimer();
  persistData();
  if (closeEditor) closeTaskEditor();
  void syncNotifications();
  announce('Tâche supprimée.');
}

function deleteEditingTask(): void {
  const task = data.tasks.find((item) => item.id === editingTaskId.value);
  if (task) deleteTask(task, true);
}

async function toggleReminders(): Promise<void> {
  try {
    if (data.remindersEnabled) {
      data.remindersEnabled = false;
      persistData();
      await cancelNotifications();
      announce('Rappels désactivés.');
      return;
    }
    if (Capacitor.isNativePlatform()) {
      const permission = await LocalNotifications.requestPermissions();
      if (permission.display !== 'granted') {
        announce('Autorise les notifications dans les réglages de ton téléphone.');
        return;
      }
    } else if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        announce('Autorise les notifications dans les réglages du navigateur.');
        return;
      }
    } else {
      announce('Les notifications ne sont pas disponibles sur cet appareil.');
      return;
    }
    data.remindersEnabled = true;
    persistData();
    await syncNotifications();
    announce('Rappels activés pour tes échéances.');
  } catch (error) {
    errorMessage.value = error instanceof Error ? `Impossible de configurer les rappels : ${error.message}` : 'Impossible de configurer les rappels.';
  }
}

function notificationId(taskId: string): number {
  let hash = 0;
  for (const character of taskId) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return Math.abs(hash) || 1;
}

async function cancelNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const storedIds = localStorage.getItem(scheduledNotificationStorageKey);
  if (!storedIds) return;
  const ids = JSON.parse(storedIds) as number[];
  if (ids.length) await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) });
  localStorage.removeItem(scheduledNotificationStorageKey);
}

async function syncNotifications(): Promise<void> {
  if (!data.remindersEnabled) return;
  try {
    const pendingTasks = data.tasks.filter((task) => task.status === 'todo');
    if (Capacitor.isNativePlatform()) {
      await cancelNotifications();
      const futureTasks = pendingTasks.filter((task) => new Date(task.deadline).getTime() > Date.now());
      if (futureTasks.length) {
        await LocalNotifications.schedule({
          notifications: futureTasks.map((task) => ({
            id: notificationId(task.id),
            title: `Échéance : ${task.title}`,
            body: `${subjectName(task.subjectId)} · ${taskKindLabel(task.kind)}`,
            schedule: { at: new Date(task.deadline), allowWhileIdle: true },
            extra: { taskId: task.id },
          })),
        });
        localStorage.setItem(scheduledNotificationStorageKey, JSON.stringify(futureTasks.map((task) => notificationId(task.id))));
      }
      return;
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      const fired = new Set(JSON.parse(localStorage.getItem('agenda-ajeris-fired-v1') ?? '[]') as string[]);
      const now = Date.now();
      for (const task of pendingTasks) {
        if (new Date(task.deadline).getTime() > now) fired.delete(task.id);
        if (fired.has(task.id) || new Date(task.deadline).getTime() > now) continue;
        new Notification(`Échéance : ${task.title}`, { body: subjectName(task.subjectId) });
        fired.add(task.id);
      }
      localStorage.setItem('agenda-ajeris-fired-v1', JSON.stringify([...fired]));
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? `Échec de la programmation des rappels : ${error.message}` : 'Échec de la programmation des rappels.';
  }
}

function openTimer(task: StudyTask): void {
  if (timerState.value && timerState.value.taskId !== task.id && timerState.value.running) {
    announce('Mets en pause la session en cours avant d’en démarrer une autre.');
    showTimer.value = true;
    return;
  }
  if (timerState.value?.taskId !== task.id) {
    timerState.value = { taskId: task.id, remainingSeconds: task.durationMinutes * 60, endsAt: null, running: false, started: false };
    timerMinutes.value = task.durationMinutes;
    persistTimer();
  }
  showTimer.value = true;
}

function persistTimer(): void {
  if (timerState.value) localStorage.setItem(timerStorageKey, JSON.stringify(timerState.value));
  else localStorage.removeItem(timerStorageKey);
}

function startTimer(): void {
  if (!timerTask.value) return;
  if (!timerState.value) {
    timerState.value = { taskId: timerTask.value.id, remainingSeconds: timerMinutes.value * 60, endsAt: null, running: false, started: false };
  }
  timerState.value.remainingSeconds = timerState.value.remainingSeconds || timerMinutes.value * 60;
  timerState.value.started = true;
  timerState.value.running = true;
  timerState.value.endsAt = Date.now() + timerState.value.remainingSeconds * 1000;
  persistTimer();
  if (timerTick) clearInterval(timerTick);
  timerTick = setInterval(tickTimer, 500);
}

function tickTimer(): void {
  if (!timerState.value?.running || !timerState.value.endsAt) return;
  timerState.value.remainingSeconds = Math.max(0, Math.ceil((timerState.value.endsAt - Date.now()) / 1000));
  if (timerState.value.remainingSeconds === 0) {
    timerState.value.running = false;
    timerState.value.endsAt = null;
    if (timerTick) clearInterval(timerTick);
    persistTimer();
    announce('Session terminée. Bravo pour ta concentration !');
    if ('Notification' in window && Notification.permission === 'granted') new Notification('Session terminée', { body: 'Bravo pour ta concentration !' });
  }
  persistTimer();
}

function pauseTimer(): void {
  if (!timerState.value) return;
  tickTimer();
  if (!timerState.value.remainingSeconds) return;
  timerState.value.running = false;
  timerState.value.endsAt = null;
  if (timerTick) clearInterval(timerTick);
  persistTimer();
}

function updateTimerDuration(): void {
  const minutes = Number(timerMinutes.value);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240 || !timerState.value || timerState.value.running) return;
  timerState.value.remainingSeconds = minutes * 60;
  persistTimer();
}

function resetTimer(): void {
  if (timerTick) clearInterval(timerTick);
  timerTick = undefined;
  if (timerState.value) {
    const task = data.tasks.find((item) => item.id === timerState.value?.taskId);
    timerState.value = task ? { taskId: task.id, remainingSeconds: timerMinutes.value * 60, endsAt: null, running: false, started: false } : null;
  }
  persistTimer();
}

function closeTimer(): void {
  showTimer.value = false;
}

function openFocusMenu(): void {
  if (timerTask.value) {
    showTimer.value = true;
    return;
  }
  showFocusPicker.value = true;
}

function closeFocusPicker(): void {
  showFocusPicker.value = false;
}

function selectFocusTask(task: StudyTask): void {
  closeFocusPicker();
  openTimer(task);
}

function addTaskForFocus(): void {
  closeFocusPicker();
  openTaskEditor();
}

function handleBackButton(event: Event): void {
  const backEvent = event as IonBackButtonEvent;
  backEvent.detail.register(10, (processNextHandler) => {
    if (showTimer.value) closeTimer();
    else if (showFocusPicker.value) closeFocusPicker();
    else if (showTaskDetails.value) closeTaskDetails();
    else if (showTaskEditor.value) closeTaskEditor();
    else if (showSubjectEditor.value) closeSubjectEditor();
    else if (activeView.value === 'subject') navigate('subjects');
    else processNextHandler();
  });
}

onMounted(() => {
  loadData();
  document.addEventListener('ionBackButton', handleBackButton);
  if (Capacitor.isNativePlatform()) {
    void CapacitorApp.addListener('backButton', () => {})
      .then((listener) => { nativeBackButtonListener = listener; })
      .catch((error: unknown) => {
        errorMessage.value = error instanceof Error ? `Bouton Retour Android indisponible : ${error.message}` : 'Bouton Retour Android indisponible.';
      });
  }
  try {
    const storedTimer = localStorage.getItem(timerStorageKey);
    if (storedTimer) {
      timerState.value = JSON.parse(storedTimer) as TimerState;
      if (timerState.value) {
        timerState.value.started = timerState.value.started ?? timerState.value.running;
        if (!timerState.value.running) timerMinutes.value = Math.max(1, Math.ceil(timerState.value.remainingSeconds / 60));
      }
      if (timerState.value?.running) {
        tickTimer();
        if (timerState.value?.running) timerTick = setInterval(tickTimer, 500);
      }
    }
  } catch (error) {
    localStorage.removeItem(timerStorageKey);
    errorMessage.value = error instanceof Error ? `Impossible de restaurer le chronomètre : ${error.message}` : 'Impossible de restaurer le chronomètre.';
  }
  if (!Capacitor.isNativePlatform()) reminderTick = setInterval(() => { void syncNotifications(); }, 60_000);
  if (data.remindersEnabled) void syncNotifications();
});

onBeforeUnmount(() => {
  document.removeEventListener('ionBackButton', handleBackButton);
  clearTaskAttachments();
  clearTaskDetailsMedia();
  if (timerTick) clearInterval(timerTick);
  if (reminderTick) clearInterval(reminderTick);
  if (recordingTick) clearInterval(recordingTick);
  if (toastTimeout) clearTimeout(toastTimeout);
  if (nativeBackButtonListener) void nativeBackButtonListener.remove();
});

watch(() => timerState.value?.taskId, () => {
  if (timerState.value && !data.tasks.some((task) => task.id === timerState.value?.taskId)) resetTimer();
});
</script>
