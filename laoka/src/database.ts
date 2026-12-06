import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import { defineCustomElements } from 'jeep-sqlite/loader';
import type { Laoka, LaokaInput } from './types';

const databaseName = 'laoka';
const connection = new SQLiteConnection(CapacitorSQLite);
let database: SQLiteDBConnection | null = null;

function db(): SQLiteDBConnection {
  if (!database) throw new Error('La base SQLite n’est pas encore initialisée.');
  return database;
}

async function persistWebStore(): Promise<void> {
  if (Capacitor.getPlatform() === 'web') await connection.saveToStore(databaseName);
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function dateAtNoon(date: string): Date {
  return new Date(`${date}T12:00:00`);
}

function addDays(date: string, days: number): string {
  const value = dateAtNoon(date);
  value.setDate(value.getDate() + days);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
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

  const existing = await connection.isConnection(databaseName, false);
  const opened = existing.result
    ? await connection.retrieveConnection(databaseName, false)
    : await connection.createConnection(databaseName, false, 'no-encryption', 1, false);
  if (!(await opened.isDBOpen()).result) await opened.open();
  await opened.execute(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS laoka (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      laoka_date TEXT NOT NULL,
      favorite INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS laoka_ingredients (
      id TEXT PRIMARY KEY NOT NULL,
      laoka_id TEXT NOT NULL REFERENCES laoka(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price INTEGER NOT NULL CHECK (price >= 0)
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS laoka_date_idx ON laoka(laoka_date);
    CREATE INDEX IF NOT EXISTS laoka_favorite_idx ON laoka(favorite);
  `);

  const seeded = await opened.query('SELECT value FROM app_settings WHERE key = ?', ['sample_seeded']);
  if (!seeded.values?.length) {
    await opened.beginTransaction();
    try {
      const count = await opened.query('SELECT COUNT(*) AS count FROM laoka');
      if (Number(count.values?.[0]?.count ?? 0) === 0) {
        const laokaId = newId();
        await opened.run(
          'INSERT INTO laoka (id, name, laoka_date, favorite) VALUES (?, ?, ?, 0)',
          [laokaId, 'Tsaramaso sy totokena', '2026-12-07'],
          false,
        );
        await opened.run(
          'INSERT INTO laoka_ingredients (id, laoka_id, name, price) VALUES (?, ?, ?, ?)',
          [newId(), laokaId, 'Tsaramaso 2 kapoaka', 3000],
          false,
        );
        await opened.run(
          'INSERT INTO laoka_ingredients (id, laoka_id, name, price) VALUES (?, ?, ?, ?)',
          [newId(), laokaId, 'Totokena fefany', 4500],
          false,
        );
      }
      await opened.run('INSERT INTO app_settings (key, value) VALUES (?, ?)', ['sample_seeded', '1'], false);
      await opened.commitTransaction();
    } catch (error) {
      try {
        await opened.rollbackTransaction();
      } catch (rollbackError) {
        console.error('Échec de l’annulation de l’initialisation des laoka.', rollbackError);
      }
      throw error;
    }
    await persistWebStore();
  }
  database = opened;
}

async function readMeals(where: string, values: (string | number)[] = []): Promise<Laoka[]> {
  const meals = await db().query(
    `SELECT id, name, laoka_date AS date, favorite FROM laoka ${where} ORDER BY laoka_date, name`,
    values,
  );
  const result: Laoka[] = [];
  for (const row of meals.values ?? []) {
    const items = await db().query(
      'SELECT id, laoka_id AS laokaId, name, price FROM laoka_ingredients WHERE laoka_id = ? ORDER BY rowid',
      [String(row.id)],
    );
    const ingredients = (items.values ?? []).map((item) => ({
      id: String(item.id),
      laokaId: String(item.laokaId),
      name: String(item.name),
      price: Number(item.price),
    }));
    result.push({
      id: String(row.id),
      name: String(row.name),
      date: String(row.date),
      favorite: Number(row.favorite) === 1,
      ingredients,
      total: ingredients.reduce((sum, item) => sum + item.price, 0),
    });
  }
  return result;
}

export async function listMeals(startDate: string, endDate: string): Promise<Laoka[]> {
  return readMeals('WHERE laoka_date >= ? AND laoka_date <= ?', [startDate, endDate]);
}

export async function listFavorites(): Promise<Laoka[]> {
  return readMeals('WHERE favorite = 1');
}

export async function saveMeal(input: LaokaInput, id?: string): Promise<void> {
  const databaseConnection = db();
  const mealId = id ?? newId();
  await databaseConnection.beginTransaction();
  try {
    if (id) {
      await databaseConnection.run(
        'UPDATE laoka SET name = ?, laoka_date = ? WHERE id = ?',
        [input.name, input.date, id],
        false,
      );
      await databaseConnection.run('DELETE FROM laoka_ingredients WHERE laoka_id = ?', [id], false);
    } else {
      await databaseConnection.run(
        'INSERT INTO laoka (id, name, laoka_date, favorite) VALUES (?, ?, ?, 0)',
        [mealId, input.name, input.date],
        false,
      );
    }
    for (const ingredient of input.ingredients) {
      await databaseConnection.run(
        'INSERT INTO laoka_ingredients (id, laoka_id, name, price) VALUES (?, ?, ?, ?)',
        [newId(), mealId, ingredient.name, ingredient.price],
        false,
      );
    }
    await databaseConnection.commitTransaction();
  } catch (error) {
    try {
      await databaseConnection.rollbackTransaction();
    } catch (rollbackError) {
      console.error('Échec de l’annulation de la sauvegarde du laoka.', rollbackError);
    }
    throw error;
  }
  await persistWebStore();
}

export async function setFavorite(id: string, favorite: boolean): Promise<void> {
  await db().run('UPDATE laoka SET favorite = ? WHERE id = ?', [favorite ? 1 : 0, id]);
  await persistWebStore();
}

export async function setMealDate(id: string, date: string): Promise<void> {
  await db().run('UPDATE laoka SET laoka_date = ? WHERE id = ?', [date, id]);
  await persistWebStore();
}

export async function deleteMeal(id: string): Promise<void> {
  await db().run('DELETE FROM laoka WHERE id = ?', [id]);
  await persistWebStore();
}

export async function copyPreviousWeek(targetStart: string, replaceTarget: boolean): Promise<number> {
  const sourceStart = addDays(targetStart, -7);
  const sourceEnd = addDays(sourceStart, 6);
  const sourceMeals = await readMeals(
    'WHERE laoka_date >= ? AND laoka_date <= ?',
    [sourceStart, sourceEnd],
  );
  if (!sourceMeals.length) return 0;

  const targetEnd = addDays(targetStart, 6);
  const targetCount = await db().query(
    'SELECT COUNT(*) AS count FROM laoka WHERE laoka_date >= ? AND laoka_date <= ?',
    [targetStart, targetEnd],
  );
  if (Number(targetCount.values?.[0]?.count ?? 0) > 0 && !replaceTarget) {
    throw new Error('La semaine cible contient déjà des laoka.');
  }

  const databaseConnection = db();
  await databaseConnection.beginTransaction();
  try {
    if (replaceTarget) {
      await databaseConnection.run(
        'DELETE FROM laoka WHERE laoka_date >= ? AND laoka_date <= ?',
        [targetStart, targetEnd],
        false,
      );
    }

    for (const meal of sourceMeals) {
      const dayOffset = Math.round(
        (dateAtNoon(meal.date).getTime() - dateAtNoon(sourceStart).getTime()) / 86_400_000,
      );
      const copiedMealId = newId();
      await databaseConnection.run(
        'INSERT INTO laoka (id, name, laoka_date, favorite) VALUES (?, ?, ?, ?)',
        [copiedMealId, meal.name, addDays(targetStart, dayOffset), meal.favorite ? 1 : 0],
        false,
      );
      for (const ingredient of meal.ingredients) {
        await databaseConnection.run(
          'INSERT INTO laoka_ingredients (id, laoka_id, name, price) VALUES (?, ?, ?, ?)',
          [newId(), copiedMealId, ingredient.name, ingredient.price],
          false,
        );
      }
    }
    await databaseConnection.commitTransaction();
  } catch (error) {
    try {
      await databaseConnection.rollbackTransaction();
    } catch (rollbackError) {
      console.error('Échec de l’annulation de la copie hebdomadaire.', rollbackError);
    }
    throw error;
  }
  await persistWebStore();
  return sourceMeals.length;
}
