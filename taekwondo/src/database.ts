import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import { defineCustomElements } from 'jeep-sqlite/loader';
import type {
  ClubEvent,
  ClubEventInput,
  Grade,
  GradeHistory,
  GradeInput,
  Member,
  MemberAttendance,
  MemberInput,
  MemberNote,
  TrainingDay,
  TrainingDayInput,
  TrainingAttendanceMember,
  TrainingExercise,
  TrainingExerciseInput,
  TheoryNote,
  Tul,
  TulInput,
} from './types';

const databaseName = 'taekwondo';
const connection = new SQLiteConnection(CapacitorSQLite);
let database: SQLiteDBConnection | null = null;

const defaultGrades = [
  ['10e Keup', 1, '#f4f4ef', null],
  ['9e Keup', 2, '#f4f4ef', '#f4c542'],
  ['8e Keup', 3, '#f4c542', null],
  ['7e Keup', 4, '#f4c542', '#31956a'],
  ['6e Keup', 5, '#31956a', null],
  ['5e Keup', 6, '#31956a', '#3284cc'],
  ['4e Keup', 7, '#3284cc', null],
  ['3e Keup', 8, '#3284cc', '#dc514b'],
  ['2e Keup', 9, '#dc514b', null],
  ['1er Keup', 10, '#dc514b', '#22252c'],
  ...Array.from({ length: 9 }, (_, index) => [
    `${index + 1}${index === 0 ? 'er' : 'e'} Dan`,
    index + 11,
    '#22252c',
    null,
  ]),
] as const;

const defaultTuls: TulInput[] = [
  {
    name: 'Chon-Ji', grade: '9e Keup', gradeRank: 2, tulNumber: 1, movementCount: 19,
    beltColor: '#f4f4ef',
    summary: 'Premier tul du système Chang-Hon. Il évoque la création du monde et le commencement de l’histoire humaine.',
    meaning: 'Ciel et Terre : les deux parties semblables du tul représentent respectivement le Ciel et la Terre.',
    techniques: 'Positions de marche et en L, blocages bas, blocages moyens avec l’avant-bras intérieur et coups de poing moyens.',
    remember: 'Premier tul ; 19 mouvements ; deux parties, Ciel et Terre.',
  },
  {
    name: 'Dan-Gun', grade: '8e Keup', gradeRank: 3, tulNumber: 2, movementCount: 21,
    beltColor: '#f4c542',
    summary: 'Nom du fondateur légendaire de la Corée dans la tradition mytho-historique.',
    meaning: 'Traditionnellement rendu par « Roi du bois de santal ». La fondation traditionnelle est datée de 2333 av. J.-C.',
    techniques: 'Blocages avec le tranchant de la main, blocages doubles des avant-bras, blocages hauts, coups de poing hauts et moyens.',
    remember: 'Personnage légendaire ; distinguer la tradition de l’histoire documentée.',
  },
  {
    name: 'Do-San', grade: '7e Keup', gradeRank: 4, tulNumber: 3, movementCount: 24,
    beltColor: '#f4c542',
    summary: 'Nom de plume du patriote et éducateur coréen Ahn Chang-Ho (1878–1938).',
    meaning: 'Les 24 mouvements représentent sa vie entière consacrée à l’éducation et au mouvement d’indépendance coréen.',
    techniques: 'Blocages de l’avant-bras extérieur, coups de poing moyens, attaques du bout des doigts, revers du poing et coups de pied de base.',
    remember: 'Ahn Chang-Ho ; 24 mouvements ; une vie consacrée à l’éducation et à l’indépendance.',
  },
  {
    name: 'Won-Hyo', grade: '6e Keup', gradeRank: 5, tulNumber: 4, movementCount: 28,
    beltColor: '#31956a',
    summary: 'Moine, penseur et auteur bouddhiste majeur du royaume de Silla (617–686).',
    meaning: 'Il a contribué au développement et à la diffusion des idées bouddhistes ; le nombre 28 n’a pas de symbolique numérique classique.',
    techniques: 'Blocages doubles et circulaires, frappes du tranchant de la main, attaques du bout des doigts, coups de poing et coups de pied.',
    remember: 'Figure religieuse et intellectuelle de Silla ; 28 mouvements.',
  },
  {
    name: 'Yul-Gok', grade: '5e Keup', gradeRank: 6, tulNumber: 5, movementCount: 38,
    beltColor: '#31956a',
    summary: 'Nom de plume de Yi I (1536–1584), philosophe et érudit de la dynastie Joseon.',
    meaning: 'Les 38 mouvements renvoient au 38e parallèle, associé au lieu de naissance de Yi I dans la tradition.',
    techniques: 'Positions assises et de marche, coups de poing, blocages des avant-bras, attaques des doigts, frappes du coude et coups de pied frontaux ou latéraux.',
    remember: 'Yi I ; 38 mouvements ; symbole du 38e parallèle.',
  },
  {
    name: 'Joong-Gun', grade: '4e Keup', gradeRank: 7, tulNumber: 6, movementCount: 32,
    beltColor: '#3284cc',
    summary: 'Hommage au patriote coréen Ahn Jung-Geun (1879–1910).',
    meaning: 'Les 32 mouvements représentent son âge au moment de son exécution selon le décompte traditionnel coréen repris par la théorie ITF.',
    techniques: 'Blocages du tranchant et du revers de la main, attaques du coude, coups de poing verticaux, blocages en U et coups de pied latéraux.',
    remember: 'Ahn Jung-Geun ; 32 mouvements selon la convention d’âge traditionnelle.',
  },
  {
    name: 'Toi-Gye', grade: '3e Keup', gradeRank: 8, tulNumber: 7, movementCount: 37,
    beltColor: '#3284cc',
    summary: 'Nom de plume de Yi Hwang (1501–1570), philosophe et érudit de la dynastie Joseon.',
    meaning: 'Les 37 mouvements renvoient au 37e parallèle, associé au lieu de naissance de Yi Hwang dans la tradition.',
    techniques: 'Blocages moyens, techniques du tranchant de la main, attaques du bout des doigts, coups de poing, coups de pied frontaux et techniques de genou.',
    remember: 'Yi Hwang ; 37 mouvements ; symbole du 37e parallèle.',
  },
  {
    name: 'Hwa-Rang', grade: '2e Keup', gradeRank: 9, tulNumber: 8, movementCount: 29,
    beltColor: '#dc514b',
    summary: 'Les Hwa-Rang étaient un groupe de jeunes de l’élite du royaume de Silla, formés moralement, intellectuellement, physiquement et martialement.',
    meaning: 'Le nom est généralement traduit par « jeunesse fleurissante ». Les 29 mouvements renvoient à la 29e division d’infanterie où le Taekwon-Do s’est développé.',
    techniques: 'Blocages de la paume et des avant-bras, frappes du poing et du tranchant de la main, attaques des doigts et coups de pied variés.',
    remember: 'Groupe ancien de Silla ; lien moderne avec la 29e division ; 29 mouvements.',
  },
  {
    name: 'Choong-Moo', grade: '1er Keup', gradeRank: 10, tulNumber: 9, movementCount: 30,
    beltColor: '#dc514b',
    summary: 'Titre honorifique de l’amiral Yi Sun-Sin (1545–1598), célèbre commandant naval de la dynastie Joseon.',
    meaning: 'Le tul se termine par une attaque de la main gauche, symbole de sa mort regrettable et du potentiel qu’il n’a pu réaliser.',
    techniques: 'Blocages doubles du tranchant de la main, frappes à main ouverte, attaques des doigts et coups de pied latéraux, sautés, circulaires et arrière.',
    remember: 'Yi Sun-Sin ; 30 mouvements ; l’attaque finale de la main gauche porte la symbolique du tul.',
  },
];

function db(): SQLiteDBConnection {
  if (!database) throw new Error('La base de données SQLite n’est pas initialisée.');
  return database;
}

async function allowMultipleTrainingDaysPerDate(databaseConnection: SQLiteDBConnection): Promise<void> {
  const indexes = await databaseConnection.query('PRAGMA index_list(training_days)');
  let hasUniqueDateConstraint = false;
  for (const index of indexes.values ?? []) {
    if (Number(index.unique) !== 1) continue;
    const indexName = String(index.name).replaceAll("'", "''");
    const columns = await databaseConnection.query(`PRAGMA index_info('${indexName}')`);
    if ((columns.values ?? []).some((column) => column.name === 'training_date')) {
      hasUniqueDateConstraint = true;
      break;
    }
  }
  if (!hasUniqueDateConstraint) return;

  await databaseConnection.execute('PRAGMA foreign_keys = OFF;', false);
  let transactionStarted = false;
  try {
    await databaseConnection.beginTransaction();
    transactionStarted = true;
    await databaseConnection.run(`CREATE TABLE training_days_replacement (
        id TEXT PRIMARY KEY NOT NULL,
        training_date TEXT NOT NULL,
        title TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT ''
      )`, [], false);
    await databaseConnection.run(
      `INSERT INTO training_days_replacement (id, training_date, title, notes)
       SELECT id, training_date, title, notes FROM training_days`,
      [],
      false,
    );
    await databaseConnection.run('DROP TABLE training_days', [], false);
    await databaseConnection.run(
      'ALTER TABLE training_days_replacement RENAME TO training_days',
      [],
      false,
    );
    await databaseConnection.commitTransaction();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      try {
        await databaseConnection.rollbackTransaction();
      } catch (rollbackError) {
        console.error('Échec de l’annulation de la migration des entraînements.', rollbackError);
      }
    }
    throw error;
  } finally {
    await databaseConnection.execute('PRAGMA foreign_keys = ON;', false);
  }

  const violations = await databaseConnection.query('PRAGMA foreign_key_check');
  if (violations.values?.length) {
    throw new Error('La migration des entraînements a révélé des références SQLite invalides.');
  }
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function initializeDatabase(): Promise<void> {
  if (database) return;
  if (Capacitor.getPlatform() === 'web') {
    await defineCustomElements(window);
    if (!document.querySelector('jeep-sqlite')) {
      document.body.append(document.createElement('jeep-sqlite'));
    }
    await customElements.whenDefined('jeep-sqlite');
    await connection.initWebStore();
  }

  const existingConnection = await connection.isConnection(databaseName, false);
  const openedDatabase = existingConnection.result
    ? await connection.retrieveConnection(databaseName, false)
    : await connection.createConnection(databaseName, false, 'no-encryption', 1, false);
  try {
    if (!(await openedDatabase.isDBOpen()).result) await openedDatabase.open();
    await openedDatabase.execute(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS grades (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      rank INTEGER NOT NULL UNIQUE,
      belt_color TEXT NOT NULL,
      stripe_color TEXT
    );
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      birth_date TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      father_name TEXT NOT NULL DEFAULT '',
      mother_name TEXT NOT NULL DEFAULT '',
      photo TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS member_grades (
      id TEXT PRIMARY KEY NOT NULL,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      grade_id TEXT NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
      obtained_at TEXT NOT NULL,
      UNIQUE(member_id, grade_id)
    );
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY NOT NULL,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS theory_tuls (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      grade TEXT NOT NULL,
      grade_rank INTEGER NOT NULL,
      tul_number INTEGER NOT NULL,
      movement_count INTEGER NOT NULL,
      belt_color TEXT NOT NULL,
      summary TEXT NOT NULL,
      meaning TEXT NOT NULL,
      techniques TEXT NOT NULL,
      remember TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS theory_notes (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS agenda_events (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      event_date TEXT NOT NULL,
      start_time TEXT NOT NULL DEFAULT '',
      end_time TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS training_days (
      id TEXT PRIMARY KEY NOT NULL,
      training_date TEXT NOT NULL,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS training_exercises (
      id TEXT PRIMARY KEY NOT NULL,
      training_day_id TEXT NOT NULL REFERENCES training_days(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL DEFAULT '',
      duration_minutes INTEGER NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS training_attendance (
      training_day_id TEXT NOT NULL REFERENCES training_days(id) ON DELETE CASCADE,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      is_present INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (training_day_id, member_id)
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
    await allowMultipleTrainingDaysPerDate(openedDatabase);
    await openedDatabase.execute(
      'CREATE INDEX IF NOT EXISTS training_days_date_idx ON training_days(training_date)',
    );

    for (let dan = 2; dan <= 9; dan++) {
      await openedDatabase.run(
        'UPDATE grades SET name = ? WHERE rank = ? AND name = ?',
        [`${dan}e Dan`, dan + 10, `${dan}er Dan`],
      );
    }

    const existing = await openedDatabase.query('SELECT COUNT(*) AS count FROM grades');
    if (Number(existing.values?.[0]?.count ?? 0) === 0) {
      for (const [name, rank, beltColor, stripeColor] of defaultGrades) {
        await openedDatabase.run(
          'INSERT INTO grades (id, name, rank, belt_color, stripe_color) VALUES (?, ?, ?, ?, ?)',
          [newId(), name, rank, beltColor, stripeColor],
        );
      }
    }
    const theorySeed = await openedDatabase.query(
      'SELECT value FROM app_settings WHERE key = ?',
      ['theory_tuls_seeded'],
    );
    if (!theorySeed.values?.length) {
      const existingTuls = await openedDatabase.query('SELECT COUNT(*) AS count FROM theory_tuls');
      if (Number(existingTuls.values?.[0]?.count ?? 0) === 0) {
        for (const tul of defaultTuls) {
          await openedDatabase.run(
            `INSERT INTO theory_tuls
             (id, name, grade, grade_rank, tul_number, movement_count, belt_color, summary, meaning, techniques, remember)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              newId(), tul.name, tul.grade, tul.gradeRank, tul.tulNumber, tul.movementCount,
              tul.beltColor, tul.summary, tul.meaning, tul.techniques, tul.remember,
            ],
          );
        }
      }
      await openedDatabase.run(
        'INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)',
        ['theory_tuls_seeded', '1'],
      );
    }
    if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
    database = openedDatabase;
  } catch (error) {
    try {
      await connection.closeConnection(databaseName, false);
    } catch (closeError) {
      console.error('Échec de la fermeture de la connexion SQLite après erreur.', closeError);
    }
    throw error;
  }
}

function gradeFromRow(row: Record<string, unknown>): Grade {
  return {
    id: String(row.id),
    name: String(row.name),
    rank: Number(row.rank),
    beltColor: String(row.belt_color),
    stripeColor: row.stripe_color === null ? null : String(row.stripe_color),
  };
}

function memberFromRow(row: Record<string, unknown>): Member {
  return {
    id: String(row.id),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    birthDate: String(row.birth_date ?? ''),
    phone: String(row.phone ?? ''),
    address: String(row.address ?? ''),
    fatherName: String(row.father_name ?? ''),
    motherName: String(row.mother_name ?? ''),
    photo: String(row.photo ?? ''),
  };
}

export async function listGrades(): Promise<Grade[]> {
  const result = await db().query('SELECT * FROM grades ORDER BY rank');
  return (result.values ?? []).map(gradeFromRow);
}

export async function saveGrade(input: GradeInput, id?: string): Promise<void> {
  if (id) {
    await db().run(
      'UPDATE grades SET name = ?, rank = ?, belt_color = ?, stripe_color = ? WHERE id = ?',
      [input.name, input.rank, input.beltColor, input.stripeColor, id],
    );
  } else {
    await db().run(
      'INSERT INTO grades (id, name, rank, belt_color, stripe_color) VALUES (?, ?, ?, ?, ?)',
      [newId(), input.name, input.rank, input.beltColor, input.stripeColor],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteGrade(id: string): Promise<void> {
  await db().run('DELETE FROM grades WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function listMembers(): Promise<Member[]> {
  const result = await db().query('SELECT * FROM members ORDER BY last_name, first_name');
  return (result.values ?? []).map(memberFromRow);
}

export async function saveMember(input: MemberInput, id?: string): Promise<void> {
  const values = [
    input.firstName.trim(),
    input.lastName.trim(),
    input.birthDate,
    input.phone.trim(),
    input.address.trim(),
    input.fatherName.trim(),
    input.motherName.trim(),
    input.photo,
  ];
  if (id) {
    await db().run(
      `UPDATE members SET first_name = ?, last_name = ?, birth_date = ?, phone = ?,
       address = ?, father_name = ?, mother_name = ?, photo = ? WHERE id = ?`,
      [...values, id],
    );
  } else {
    await db().run(
      `INSERT INTO members
       (id, first_name, last_name, birth_date, phone, address, father_name, mother_name, photo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), ...values],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteMember(id: string): Promise<void> {
  await db().run('DELETE FROM members WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function listMemberGrades(memberId: string): Promise<GradeHistory[]> {
  const result = await db().query(
    `SELECT mg.id, mg.member_id, mg.grade_id, mg.obtained_at,
      g.name AS grade_name, g.belt_color, g.stripe_color, g.rank
     FROM member_grades mg JOIN grades g ON g.id = mg.grade_id
     WHERE mg.member_id = ? ORDER BY mg.obtained_at, g.rank`,
    [memberId],
  );
  return (result.values ?? []).map((row) => ({
    id: String(row.id),
    memberId: String(row.member_id),
    gradeId: String(row.grade_id),
    obtainedAt: String(row.obtained_at),
    gradeName: String(row.grade_name),
    beltColor: String(row.belt_color),
    stripeColor: row.stripe_color === null ? null : String(row.stripe_color),
    rank: Number(row.rank),
  }));
}

export async function saveMemberGrade(
  memberId: string,
  gradeId: string,
  obtainedAt: string,
  id?: string,
): Promise<void> {
  if (id) {
    await db().run(
      'UPDATE member_grades SET grade_id = ?, obtained_at = ? WHERE id = ?',
      [gradeId, obtainedAt, id],
    );
  } else {
    await db().run(
      'INSERT INTO member_grades (id, member_id, grade_id, obtained_at) VALUES (?, ?, ?, ?)',
      [newId(), memberId, gradeId, obtainedAt],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteMemberGrade(id: string): Promise<void> {
  await db().run('DELETE FROM member_grades WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function listNotes(memberId: string): Promise<MemberNote[]> {
  const result = await db().query(
    'SELECT * FROM notes WHERE member_id = ? ORDER BY created_at DESC',
    [memberId],
  );
  return (result.values ?? []).map((row) => ({
    id: String(row.id),
    memberId: String(row.member_id),
    content: String(row.content),
    createdAt: String(row.created_at),
  }));
}

export async function saveNote(memberId: string, content: string, id?: string): Promise<void> {
  if (id) {
    await db().run('UPDATE notes SET content = ? WHERE id = ?', [content.trim(), id]);
  } else {
    await db().run(
      'INSERT INTO notes (id, member_id, content, created_at) VALUES (?, ?, ?, ?)',
      [newId(), memberId, content.trim(), new Date().toISOString()],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteNote(id: string): Promise<void> {
  await db().run('DELETE FROM notes WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

function tulFromRow(row: Record<string, unknown>): Tul {
  return {
    id: String(row.id),
    name: String(row.name),
    grade: String(row.grade),
    gradeRank: Number(row.grade_rank),
    tulNumber: Number(row.tul_number),
    movementCount: Number(row.movement_count),
    beltColor: String(row.belt_color),
    summary: String(row.summary),
    meaning: String(row.meaning),
    techniques: String(row.techniques),
    remember: String(row.remember),
  };
}

export async function listTuls(): Promise<Tul[]> {
  const result = await db().query('SELECT * FROM theory_tuls ORDER BY grade_rank, tul_number, name');
  return (result.values ?? []).map(tulFromRow);
}

export async function saveTul(input: TulInput, id?: string): Promise<void> {
  const values = [
    input.name.trim(), input.grade.trim(), input.gradeRank, input.tulNumber, input.movementCount,
    input.beltColor, input.summary.trim(), input.meaning.trim(), input.techniques.trim(), input.remember.trim(),
  ];
  if (id) {
    await db().run(
      `UPDATE theory_tuls SET name = ?, grade = ?, grade_rank = ?, tul_number = ?,
       movement_count = ?, belt_color = ?, summary = ?, meaning = ?, techniques = ?, remember = ?
       WHERE id = ?`,
      [...values, id],
    );
  } else {
    await db().run(
      `INSERT INTO theory_tuls
       (id, name, grade, grade_rank, tul_number, movement_count, belt_color, summary, meaning, techniques, remember)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), ...values],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteTul(id: string): Promise<void> {
  await db().run('DELETE FROM theory_tuls WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function listTheoryNotes(): Promise<TheoryNote[]> {
  const result = await db().query('SELECT * FROM theory_notes ORDER BY updated_at DESC');
  return (result.values ?? []).map((row) => ({
    id: String(row.id),
    title: String(row.title),
    content: String(row.content),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
}

export async function saveTheoryNote(title: string, content: string, id?: string): Promise<void> {
  const now = new Date().toISOString();
  if (id) {
    await db().run(
      'UPDATE theory_notes SET title = ?, content = ?, updated_at = ? WHERE id = ?',
      [title.trim(), content.trim(), now, id],
    );
  } else {
    await db().run(
      'INSERT INTO theory_notes (id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [newId(), title.trim(), content.trim(), now, now],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteTheoryNote(id: string): Promise<void> {
  await db().run('DELETE FROM theory_notes WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function listAgendaEvents(): Promise<ClubEvent[]> {
  const result = await db().query(
    'SELECT * FROM agenda_events ORDER BY event_date, start_time, title',
  );
  return (result.values ?? []).map((row) => ({
    id: String(row.id),
    title: String(row.title),
    date: String(row.event_date),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    location: String(row.location),
    details: String(row.details),
  }));
}

export async function saveAgendaEvent(input: ClubEventInput, id?: string): Promise<void> {
  const values = [
    input.title.trim(),
    input.date,
    input.startTime,
    input.endTime,
    input.location.trim(),
    input.details.trim(),
  ];
  if (id) {
    await db().run(
      `UPDATE agenda_events SET title = ?, event_date = ?, start_time = ?,
       end_time = ?, location = ?, details = ? WHERE id = ?`,
      [...values, id],
    );
  } else {
    await db().run(
      `INSERT INTO agenda_events
       (id, title, event_date, start_time, end_time, location, details)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [newId(), ...values],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteAgendaEvent(id: string): Promise<void> {
  await db().run('DELETE FROM agenda_events WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

function trainingExerciseFromRow(row: Record<string, unknown>): TrainingExercise {
  return {
    id: String(row.id),
    trainingDayId: String(row.training_day_id),
    title: String(row.title),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    durationMinutes: Number(row.duration_minutes),
    details: String(row.details),
    completed: Number(row.completed) === 1,
  };
}

export async function listTrainingExercises(trainingDayId: string): Promise<TrainingExercise[]> {
  const result = await db().query(
    `SELECT * FROM training_exercises
     WHERE training_day_id = ? ORDER BY start_time, rowid`,
    [trainingDayId],
  );
  return (result.values ?? []).map(trainingExerciseFromRow);
}

export async function listTrainingDays(date: string): Promise<TrainingDay[]> {
  const result = await db().query(
    'SELECT * FROM training_days WHERE training_date = ? ORDER BY rowid DESC',
    [date],
  );
  return Promise.all((result.values ?? []).map(async (row) => {
    const id = String(row.id);
    return {
      id,
      date: String(row.training_date),
      title: String(row.title),
      notes: String(row.notes),
      exercises: await listTrainingExercises(id),
    };
  }));
}

export async function saveTrainingDay(input: TrainingDayInput, id?: string): Promise<string> {
  const values = [input.date, input.title.trim(), input.notes.trim()];
  const savedId = id ?? newId();
  if (id) {
    await db().run(
      'UPDATE training_days SET training_date = ?, title = ?, notes = ? WHERE id = ?',
      [...values, id],
    );
  } else {
    await db().run(
      'INSERT INTO training_days (id, training_date, title, notes) VALUES (?, ?, ?, ?)',
      [savedId, ...values],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
  return savedId;
}

export async function deleteTrainingDay(id: string): Promise<void> {
  await db().run('DELETE FROM training_days WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function saveTrainingExercise(input: TrainingExerciseInput, id?: string): Promise<void> {
  const values = [
    input.trainingDayId,
    input.title.trim(),
    input.startTime,
    input.endTime,
    input.durationMinutes,
    input.details.trim(),
    input.completed ? 1 : 0,
  ];
  if (id) {
    await db().run(
      `UPDATE training_exercises SET training_day_id = ?, title = ?, start_time = ?,
       end_time = ?, duration_minutes = ?, details = ?, completed = ? WHERE id = ?`,
      [...values, id],
    );
  } else {
    await db().run(
      `INSERT INTO training_exercises
       (id, training_day_id, title, start_time, end_time, duration_minutes, details, completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), ...values],
    );
  }
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function deleteTrainingExercise(id: string): Promise<void> {
  await db().run('DELETE FROM training_exercises WHERE id = ?', [id]);
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function listTrainingAttendance(
  trainingDayId: string,
  initializeRoster = false,
): Promise<TrainingAttendanceMember[]> {
  if (initializeRoster) {
    await db().run(
      `INSERT OR IGNORE INTO training_attendance (training_day_id, member_id, is_present)
       SELECT ?, id, 0 FROM members`,
      [trainingDayId],
    );
    if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
  }
  const result = await db().query(
    `SELECT m.id AS member_id, m.first_name, m.last_name, m.phone, m.photo,
       (SELECT g.name
        FROM member_grades mg JOIN grades g ON g.id = mg.grade_id
        WHERE mg.member_id = m.id
        ORDER BY mg.obtained_at DESC, g.rank DESC LIMIT 1) AS current_grade,
       COALESCE(ta.is_present, 0) AS is_present,
       CASE WHEN ta.member_id IS NULL THEN 0 ELSE 1 END AS is_tracked
     FROM members m
     LEFT JOIN training_attendance ta
       ON ta.member_id = m.id AND ta.training_day_id = ?
     ORDER BY m.last_name, m.first_name`,
    [trainingDayId],
  );
  return (result.values ?? []).map((row) => ({
    memberId: String(row.member_id),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    phone: String(row.phone ?? ''),
    photo: String(row.photo ?? ''),
    currentGrade: row.current_grade ? String(row.current_grade) : null,
    present: Number(row.is_present) === 1,
    tracked: Number(row.is_tracked) === 1,
  }));
}

export async function setTrainingAttendance(
  trainingDayId: string,
  memberId: string,
  present: boolean,
): Promise<void> {
  await db().run(
    `INSERT INTO training_attendance (training_day_id, member_id, is_present)
     VALUES (?, ?, ?)
     ON CONFLICT (training_day_id, member_id) DO UPDATE SET is_present = excluded.is_present`,
    [trainingDayId, memberId, present ? 1 : 0],
  );
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

export async function listMemberAttendance(memberId: string): Promise<MemberAttendance[]> {
  const result = await db().query(
    `SELECT ta.training_day_id, td.training_date, td.title, ta.is_present
     FROM training_attendance ta
     JOIN training_days td ON td.id = ta.training_day_id
     WHERE ta.member_id = ?
     ORDER BY td.training_date DESC, td.title`,
    [memberId],
  );
  return (result.values ?? []).map((row) => ({
    trainingDayId: String(row.training_day_id),
    date: String(row.training_date),
    trainingTitle: String(row.title),
    present: Number(row.is_present) === 1,
  }));
}
