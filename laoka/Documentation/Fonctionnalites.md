# Listes des elements cles pour le developpement d'application mobile en utilisant v-ionic :

# 1- Base de donnee: 
1. Dans */src/database.ts*
    1. La database laoka n'est pas encore creee mais elle sera cree a l'execution de l'application 
    - dans : */data/user/0/mg.itu.laoka/databases/laokaSQLite.db*
    
2. Creation de la base et connexion a la base laoka.db 
```ts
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
```
3. initilisation des tables: *les scripts SQL*
```ts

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
// Creation et insertions des tables SQL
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

// Insertions des donnees 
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
```
